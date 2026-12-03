import type { Request, Response } from 'express';
import { AppError } from '../lib/app-error.ts';
import { parseBillingProfile, parseBillingProfileVersion } from '../lib/billing-profile-validation.ts';
import { parseUserId } from '../lib/user-validation.ts';
import { listBillingProfiles, createBillingProfile, updateBillingProfile, removeBillingProfile } from '../services/billing-profile.service.ts';
import type { UserLocals } from '../types/user.ts';
type BillingResponse = Response<unknown, UserLocals>;
function actor(res: BillingResponse) {
  if (!res.locals.session) throw new AppError(401, 'Unauthorized');
  return res.locals.session;
}
export async function list(req: Request, res: BillingResponse) {
  if (Object.keys(req.query).length) throw new AppError(400, 'Query parameters are not supported');
  res.json({ profiles: await listBillingProfiles(actor(res), parseUserId(req.params.id)) });
}
export async function create(req: Request, res: BillingResponse) {
  res.status(201).json({ profile: await createBillingProfile(actor(res), parseUserId(req.params.id), parseBillingProfile(req.body)) });
}
export async function update(req: Request, res: BillingResponse) {
  const input = parseBillingProfile(req.body, true);
  res.json({ profile: await updateBillingProfile(actor(res), parseUserId(req.params.id), parseUserId(req.params.profileId), parseBillingProfileVersion(req.body), input) });
}
export async function remove(req: Request, res: BillingResponse) {
  if (!req.body || Object.keys(req.body).some((key) => key !== 'version') || Object.keys(req.query).length) throw new AppError(400, 'Only the profile version is supported');
  await removeBillingProfile(actor(res), parseUserId(req.params.id), parseUserId(req.params.profileId), parseBillingProfileVersion(req.body));
  res.json({ deleted: true });
}
