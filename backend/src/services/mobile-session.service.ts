import { createHash, randomBytes } from 'node:crypto';
import type { Prisma } from '../generated/prisma/client.ts';
import { AppError } from '../lib/app-error.ts';
import { createAccessGrant } from '../lib/jwt.ts';
import { prisma } from '../lib/prisma.ts';
import type { SessionIdentity } from '../types/user.ts';

const sessionLifetimeSeconds = 30 * 24 * 60 * 60;

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function rememberMobileSession(tx: Prisma.TransactionClient, user: SessionIdentity) {
  const refreshToken = randomBytes(32).toString('base64url');
  const sessionExpiresAt = new Date((Math.floor(Date.now() / 1000) + sessionLifetimeSeconds) * 1000);
  await tx.mobileSession.deleteMany({ where: { userId: user.id, expiresAt: { lte: new Date() } } });
  await tx.mobileSession.create({ data: {
    userId: user.id, sessionVersion: user.sessionVersion, tokenHash: hashToken(refreshToken), expiresAt: sessionExpiresAt,
  } });
  return { refreshToken, sessionExpiresAt };
}

export async function renewMobile(token: string) {
  const session = await prisma.mobileSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, sessionVersion: true, user: { select: { id: true, sessionVersion: true, status: true } } },
  });
  if (!session || session.user.status !== 'ACTIVE' || session.user.sessionVersion !== session.sessionVersion) {
    throw new AppError(401, 'Unauthorized');
  }
  return createAccessGrant(session.user, session.expiresAt);
}

export async function revokeMobile(token: string) {
  await prisma.mobileSession.deleteMany({ where: { tokenHash: hashToken(token) } });
}
