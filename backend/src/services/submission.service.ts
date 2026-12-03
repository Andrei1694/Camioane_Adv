import { createHash } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { AppError } from '../lib/app-error.ts';
import { serializable } from '../lib/transaction.ts';
import { isRoleValid } from '../lib/role.ts';
import { isVideoMimeType } from '../lib/file-validation.ts';
import type { SubmissionInput, SubmissionQuoteInput, SubmissionStatusInput } from '../lib/submission-validation.ts';
import type { SessionIdentity } from '../types/user.ts';
const conflict = 'The account or campaign changed. Please retry.';
async function access(tx: Prisma.TransactionClient, actor: SessionIdentity) {
  const user = await tx.user.findUnique({ where: { id: actor.id }, select: { status: true, sessionVersion: true, role: true } });
  if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== actor.sessionVersion) throw new AppError(401, 'Unauthorized');
  return user.role.name === 'ADMIN' && isRoleValid(user.role);
}
function addDays(date: string, count: number) {
  const value = new Date(date + 'T12:00:00Z');
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== date) throw new AppError(400, 'Invalid start date');
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}
function localNow() {
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return format.format(new Date()).replace(' ', 'T');
}
async function quote(tx: Prisma.TransactionClient, actor: SessionIdentity, input: SubmissionQuoteInput) {
  await access(tx, actor);
  const file = await tx.uploadedFile.findFirst({ where: { id: input.fileId, ownerId: actor.id, deleting: false } });
  if (!file || !isVideoMimeType(file.mimeType)) throw new AppError(404, 'Your video was not found');
  if (!file.durationSeconds || !Number.isFinite(file.durationSeconds)) throw new AppError(409, 'Upload this video again to validate its duration');
  const startDate = input.start.slice(0, 10);
  addDays(startDate, 0);
  if (input.start <= localNow()) throw new AppError(400, 'The campaign must start in the future (Europe/Bucharest)');
  const plus = input.product === 'Plus';
  if (plus && (!input.days || !input.targeting || input.budgetMinor < 5100)) throw new AppError(400, 'Plus requires targeting and a period');
  const timeFrom = plus && input.targeting === 'time' ? input.timeFrom : input.start.slice(11);
  const timeTo = plus && input.targeting === 'time' ? input.timeTo : '22:00';
  if (!timeFrom || !timeTo || timeFrom < '08:00' || timeFrom >= timeTo || timeTo > '22:00' || input.start.slice(11) !== timeFrom) throw new AppError(400, 'Choose an increasing time window between 08:00 and 22:00');
  if (plus && input.targeting === 'segment' && timeFrom !== '08:00') throw new AppError(400, 'Segment campaigns start at 08:00');
  const durationSeconds = Math.ceil(file.durationSeconds);
  const unitPriceMinor = durationSeconds * (plus ? 10 : 5);
  if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor < 1 || unitPriceMinor > 2147483647) throw new AppError(422, 'Invalid video duration');
  const playbacks = Math.floor(input.budgetMinor / unitPriceMinor);
  if (playbacks < 1) throw new AppError(400, 'The budget must cover at least one full playback');
  // Eight hours minus 30% reserved, mirrored by the website's demonstration calculator.
  const maximumDailyPlaybacks = Math.floor((8 * 60 * 60 * 0.7) / durationSeconds);
  if (maximumDailyPlaybacks < 1) throw new AppError(422, 'The video exceeds the demonstration daily playback capacity');
  const operatingDays = Math.max(plus ? input.days! : 3, Math.ceil(playbacks / maximumDailyPlaybacks));
  if (operatingDays > 365) throw new AppError(400, 'Campaign period exceeds 365 days');
  const promotion = await tx.campaignPromotion.findUnique({ where: { userId: actor.id } });
  const availableMinor = promotion ? promotion.grantMinor - promotion.usedMinor : 5000;
  const creditAppliedMinor = Math.min(input.budgetMinor, availableMinor);
  return { durationSeconds, unitPriceMinor, playbacks, operatingDays, endLocal: addDays(startDate, operatingDays - 1), timeFrom, timeTo,
    budgetMinor: input.budgetMinor, creditAppliedMinor, dueMinor: input.budgetMinor - creditAppliedMinor, currency: 'RON' as const, capacityConfirmed: false };
}
const publicInclude = { file: { select: { id: true, originalName: true, mimeType: true, size: true, durationSeconds: true,
  preview: { select: { status: true, size: true } } } } } as const;
function publicSubmission(value: Prisma.CampaignSubmissionGetPayload<{ include: typeof publicInclude }>) {
  const { requestHash: _hash, requestKey: _key, ...result } = value;
  return { ...result, capacityConfirmed: false, file: { ...result.file, downloadUrl: '/files/' + result.file.id + '/download' } };
}
export function quoteSubmission(actor: SessionIdentity, input: SubmissionQuoteInput) {
  return serializable((tx) => quote(tx, actor, input), conflict);
}
export function getPromotionBalance(actor: SessionIdentity) {
  return serializable(async (tx) => {
    await access(tx, actor);
    const promotion = await tx.campaignPromotion.findUnique({ where: { userId: actor.id } });
    const grantMinor = promotion?.grantMinor ?? 5000;
    const usedMinor = promotion?.usedMinor ?? 0;
    return { currency: 'RON' as const, grantMinor, usedMinor, availableMinor: grantMinor - usedMinor };
  }, conflict);
}
export async function createSubmission(actor: SessionIdentity, input: SubmissionInput) {
  const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  async function findExisting(tx: Prisma.TransactionClient) {
    const existing = await tx.campaignSubmission.findUnique({ where: { ownerId_requestKey: { ownerId: actor.id, requestKey: input.requestKey } }, include: publicInclude });
    if (existing && existing.requestHash !== requestHash) throw new AppError(409, 'This request key was already used for a different campaign');
    return existing;
  }
  try {
    return await serializable(async (tx) => {
      await access(tx, actor);
      const existing = await findExisting(tx);
      if (existing) return publicSubmission(existing);
      const totals = await quote(tx, actor, input);
      const billing = await tx.billingProfile.findFirst({ where: { id: input.billingProfileId, userId: actor.id } });
      if (!billing) throw new AppError(404, 'Billing profile not found');
      if (billing.version !== input.billingVersion) throw new AppError(409, 'Billing details changed. Review them before confirming');
      const promotion = await tx.campaignPromotion.upsert({ where: { userId: actor.id }, create: { userId: actor.id }, update: {} });
      const creditAppliedMinor = Math.min(input.budgetMinor, promotion.grantMinor - promotion.usedMinor);
      const dueMinor = input.budgetMinor - creditAppliedMinor;
      if (creditAppliedMinor !== input.expectedCreditMinor || dueMinor !== input.expectedDueMinor) throw new AppError(409, 'Promotional credit changed. Recheck the totals before confirming');
      if (creditAppliedMinor) {
        const changed = await tx.campaignPromotion.updateMany({ where: { userId: actor.id, usedMinor: promotion.usedMinor }, data: { usedMinor: { increment: creditAppliedMinor } } });
        if (changed.count !== 1) throw new AppError(409, conflict);
      }
      // Also classify files submitted by clients that uploaded through the original file endpoint.
      await tx.uploadedFile.updateMany({ where: { id: input.fileId, campaignUpload: false }, data: { campaignUpload: true } });
      const saved = await tx.campaignSubmission.create({ data: {
        ownerId: actor.id, fileId: input.fileId, requestKey: input.requestKey, requestHash, name: input.name,
        product: input.product, route: input.route, targeting: input.product === 'Plus' ? input.targeting : null,
        startLocal: input.start, timeFrom: totals.timeFrom, timeTo: totals.timeTo, operatingDays: totals.operatingDays,
        endLocal: totals.endLocal, durationSeconds: totals.durationSeconds, unitPriceMinor: totals.unitPriceMinor,
        budgetMinor: input.budgetMinor, playbacks: totals.playbacks, creditAppliedMinor, dueMinor,
        billingSnapshot: { profileId: billing.id, version: billing.version, customerType: billing.customerType,
          name: billing.name, cui: billing.cui, phone: billing.phone, address: billing.address, email: billing.email },
        status: dueMinor ? 'AWAITING_PAYMENT' : 'UNDER_REVIEW', paymentStatus: dueMinor ? 'PENDING' : 'CREDIT_COVERED',
      }, include: publicInclude });
      return publicSubmission(saved);
    }, conflict);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return serializable(async (tx) => { await access(tx, actor); const existing = await findExisting(tx); if (!existing) throw new AppError(409, conflict); return publicSubmission(existing); }, conflict);
    }
    throw error;
  }
}
export function listSubmissions(actor: SessionIdentity, limit: number, offset: number, adminOnly = false) {
  return serializable(async (tx) => {
    const admin = await access(tx, actor);
    if (adminOnly && !admin) throw new AppError(403, 'Administrator access is required');
    const where = adminOnly ? {} : { ownerId: actor.id };
    return { campaigns: (await tx.campaignSubmission.findMany({ where, take: limit, skip: offset, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], include: publicInclude })).map(publicSubmission), total: await tx.campaignSubmission.count({ where }) };
  }, conflict);
}
export function getSubmission(actor: SessionIdentity, id: string) {
  return serializable(async (tx) => {
    const admin = await access(tx, actor);
    const value = await tx.campaignSubmission.findFirst({ where: { id, ...(admin ? {} : { ownerId: actor.id }) }, include: publicInclude });
    if (!value) throw new AppError(404, 'Campaign not found');
    return publicSubmission(value);
  }, conflict);
}

export function updateSubmissionStatus(actor: SessionIdentity, id: string, input: SubmissionStatusInput) {
  return serializable(async (tx) => {
    if (!await access(tx, actor)) throw new AppError(403, 'Administrator access is required');
    const current = await tx.campaignSubmission.findUnique({ where: { id }, include: publicInclude });
    if (!current) throw new AppError(404, 'Campaign not found');
    if (current.version !== input.version) throw new AppError(409, 'The campaign changed. Reload it before changing its status');
    if (current.status === input.status) return publicSubmission(current);
    const result = await tx.campaignSubmission.updateMany({ where: { id, version: input.version },
      data: { status: input.status, version: { increment: 1 } } });
    if (result.count !== 1) throw new AppError(409, conflict);
    if (input.status === 'APPROVED') {
      await tx.uploadedFile.update({ where: { id: current.fileId }, data: { campaignPublishedAt: new Date(), campaignUpload: true } });
    }
    const updated = await tx.campaignSubmission.findUnique({ where: { id }, include: publicInclude });
    if (!updated) throw new AppError(404, 'Campaign not found');
    return publicSubmission(updated);
  }, conflict);
}
