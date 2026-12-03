import type { Prisma } from '../generated/prisma/client.ts';
import { requireSelfOrAdministrator } from '../lib/access.ts';
import { AppError } from '../lib/app-error.ts';
import { serializable } from '../lib/transaction.ts';
import type { BillingProfileInput } from '../lib/billing-profile-validation.ts';
import type { SessionIdentity } from '../types/user.ts';

const select = { id: true, customerType: true, name: true, cui: true, address: true, email: true, phone: true, version: true, createdAt: true, updatedAt: true } satisfies Prisma.BillingProfileSelect;
const conflict = 'Billing profile changed. Reload the saved profile and try again.';
async function authorize(tx: Prisma.TransactionClient, actor: SessionIdentity, userId: string) {
  await requireSelfOrAdministrator(tx, actor, userId);
  if (!await tx.user.findUnique({ where: { id: userId }, select: { id: true } })) throw new AppError(404, 'User not found');
}
async function mirrorCompany(tx: Prisma.TransactionClient, userId: string, input: BillingProfileInput) {
  if (!input.cui) throw new AppError(400, 'Company CUI is required');
  const data = { companyName: input.name, cui: input.cui, address: input.address, email: input.email };
  await tx.userBilling.upsert({ where: { userId }, create: { userId, ...data }, update: data });
}
export function listBillingProfiles(actor: SessionIdentity, userId: string) {
  return serializable(async (tx) => {
    await authorize(tx, actor, userId);
    return tx.billingProfile.findMany({ where: { userId }, select, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  }, conflict);
}
export function createBillingProfile(actor: SessionIdentity, userId: string, input: BillingProfileInput) {
  return serializable(async (tx) => {
    await authorize(tx, actor, userId);
    const primary = input.customerType === 'COMPANY' && !await tx.billingProfile.findUnique({ where: { userId_legacyKey: { userId, legacyKey: 'company' } }, select: { id: true } });
    const profile = await tx.billingProfile.create({ data: { userId, ...input, legacyKey: primary ? 'company' : null }, select });
    if (primary) await mirrorCompany(tx, userId, input);
    return profile;
  }, conflict);
}
export function updateBillingProfile(actor: SessionIdentity, userId: string, id: string, version: number, input: BillingProfileInput) {
  return serializable(async (tx) => {
    await authorize(tx, actor, userId);
    const current = await tx.billingProfile.findFirst({ where: { id, userId }, select: { version: true, legacyKey: true } });
    if (!current) throw new AppError(404, 'Billing profile not found');
    if (current.version !== version) throw new AppError(409, conflict);
    const updated = await tx.billingProfile.updateMany({ where: { id, userId, version }, data: { ...input, version: { increment: 1 }, ...(input.customerType === 'INDIVIDUAL' ? { legacyKey: null } : {}) } });
    if (updated.count !== 1) throw new AppError(409, conflict);
    if (current.legacyKey === 'company') {
      if (input.customerType === 'COMPANY') await mirrorCompany(tx, userId, input);
      else await tx.userBilling.deleteMany({ where: { userId } });
    }
    return tx.billingProfile.findUniqueOrThrow({ where: { id }, select });
  }, conflict);
}
export function removeBillingProfile(actor: SessionIdentity, userId: string, id: string, version: number) {
  return serializable(async (tx) => {
    await authorize(tx, actor, userId);
    const current = await tx.billingProfile.findFirst({ where: { id, userId }, select: { version: true, legacyKey: true } });
    if (!current) throw new AppError(404, 'Billing profile not found');
    if (current.version !== version) throw new AppError(409, conflict);
    const removed = await tx.billingProfile.deleteMany({ where: { id, userId, version } });
    if (removed.count !== 1) throw new AppError(409, conflict);
    if (current.legacyKey === 'company') await tx.userBilling.deleteMany({ where: { userId } });
    // Campaniile păstrează copia datelor de facturare, independent de profil.
  }, conflict);
}
