import { errors, jwtVerify, SignJWT } from 'jose';
import { authConfig } from '../config/auth.ts';
import type { AuthenticationData, PublicUser, SessionIdentity } from '../types/user.ts';
import { AppError } from './app-error.ts';
import { isUserId } from './user-validation.ts';

const issuer = 'camioane-api';
const audience = 'camioane-frontend';
const accessLifetimeSeconds = 3600;

export async function createAccessGrant(identity: SessionIdentity, sessionExpiresAt?: Date) {
  const now = Math.floor(Date.now() / 1000);
  const normalExpiry = now + accessLifetimeSeconds;
  const expiry = sessionExpiresAt ? Math.min(normalExpiry, Math.floor(sessionExpiresAt.getTime() / 1000)) : normalExpiry;
  if (expiry <= now) throw new AppError(401, 'Unauthorized');
  const accessToken = await new SignJWT({ sessionVersion: identity.sessionVersion })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(identity.id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(now)
    .setExpirationTime(expiry)
    .sign(authConfig.jwtSecret);

  return { accessToken, tokenType: 'Bearer' as const, expiresIn: expiry - now };
}

export async function createAuthenticationData(user: PublicUser & SessionIdentity): Promise<AuthenticationData> {
  return {
    user: {
      id: user.id, email: user.email, role: user.role, avatar: user.avatar,
      displayName: user.displayName, phone: user.phone, status: user.status,
      createdAt: user.createdAt, lastLoginAt: user.lastLoginAt,
    },
    ...await createAccessGrant(user),
  };
}

export async function verifyAccessToken(token: string): Promise<SessionIdentity> {
  try {
    const { payload } = await jwtVerify(token, authConfig.jwtSecret, {
      algorithms: ['HS256'],
      typ: 'JWT',
      issuer,
      audience,
      requiredClaims: ['sub', 'iat', 'exp', 'sessionVersion'],
      maxTokenAge: accessLifetimeSeconds,
    });

    if (!isUserId(payload.sub) || typeof payload.sessionVersion !== 'number'
      || !Number.isSafeInteger(payload.sessionVersion) || payload.sessionVersion < 0) {
      throw new AppError(401, 'Unauthorized');
    }

    return { id: payload.sub, sessionVersion: payload.sessionVersion };
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      throw new AppError(401, 'Unauthorized');
    }

    throw error;
  }
}
