import type { Request, Response } from 'express';
import { renewMobile, revokeMobile } from '../services/mobile-session.service.ts';
import { AppError } from '../lib/app-error.ts';
import { parseCreateUser, parseCredentials, parseRefreshToken, parseRegistration, parseUpdateUser, parseUserId, parseSelfProfile } from '../lib/user-validation.ts';
import type { AvatarService } from '../services/avatar.service.ts';
import { createUser, deleteUser, listUsers, loginUser, registerUser, updateUser, updateSelfProfile } from '../services/user.service.ts';
import type { UserLocals } from '../types/user.ts';

type UserResponse = Response<unknown, UserLocals>;

function actor(res: UserResponse) {
  if (!res.locals.session) throw new AppError(401, 'Unauthorized');
  return res.locals.session;
}

export async function login(req: Request, res: Response) {
  res.json(await loginUser(parseCredentials(req.body)));
}

export async function mobileLogin(req: Request, res: Response) {
  res.json(await loginUser(parseCredentials(req.body), true));
}

export async function mobileRefresh(req: Request, res: Response) {
  res.json(await renewMobile(parseRefreshToken(req.body)));
}

export async function mobileLogout(req: Request, res: Response) {
  await revokeMobile(parseRefreshToken(req.body));
  res.status(204).end();
}

export async function register(req: Request, res: Response) {
  res.status(201).json(await registerUser(parseRegistration(req.body)));
}

export function me(req: Request, res: UserResponse) {
  if (!res.locals.user) throw new AppError(401, 'Unauthorized');
  res.json({ user: res.locals.user });
}
export async function saveSelfProfile(req: Request, res: UserResponse) {
  if (Object.keys(req.query).length) throw new AppError(400, 'Query parameters are not supported');
  res.json({ user: await updateSelfProfile(actor(res), parseSelfProfile(req.body)) });
}

export async function list(req: Request, res: UserResponse) {
  res.json({ users: await listUsers(actor(res)) });
}

export async function create(req: Request, res: UserResponse) {
  res.status(201).json({ user: await createUser(actor(res), parseCreateUser(req.body)) });
}

export async function update(req: Request, res: UserResponse) {
  res.json({ user: await updateUser(actor(res), parseUserId(req.params.id), parseUpdateUser(req.body)) });
}

export function createRemoveUser(avatars: AvatarService) {
  return async function remove(req: Request, res: UserResponse) {
    const avatar = await deleteUser(actor(res), parseUserId(req.params.id));
    await avatars.discard(avatar);
    res.status(204).end();
  };
}
