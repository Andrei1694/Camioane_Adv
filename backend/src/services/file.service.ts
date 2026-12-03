import { createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Prisma } from '../generated/prisma/client.ts';
import type { UploadedFile } from '../generated/prisma/client.ts';
import { AppError } from '../lib/app-error.ts';
import { InvalidVideoError, probeVideo } from '../lib/ffmpeg.ts';
import { isVideoMimeType } from '../lib/file-validation.ts';
import { prisma } from '../lib/prisma.ts';
import { isRoleValid } from '../lib/role.ts';
import { StorageNotFoundError } from '../storage/file-storage.ts';
import type { FileStorage, FileStorageRegistry } from '../storage/file-storage.ts';
import type { FilePagination, StoredUpload } from '../types/file.ts';
import type { SessionIdentity } from '../types/user.ts';

function publicFile(file: UploadedFile) {
  return {
    id: file.id,
    ownerId: file.ownerId,
    originalName: file.originalName,
    mimeType: file.mimeType,
    size: file.size,
    createdAt: file.createdAt,
    durationSeconds: file.durationSeconds,
    ...(file.campaignPublishedAt && { campaignPublishedAt: file.campaignPublishedAt }),
    downloadUrl: `/files/${file.id}/download`,
  };
}

async function transaction<T>(action: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  // The third attempt returns or throws, so the loop never ends on its own.
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(action, { isolationLevel: 'Serializable' });
    } catch (error) {
      const conflict = (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034')
        || (error instanceof Error && error.name === 'DriverAdapterError'
          && typeof error.cause === 'object' && error.cause !== null
          && 'kind' in error.cause && error.cause.kind === 'TransactionWriteConflict');
      if (!conflict) throw error;
      if (attempt === 2) throw new AppError(409, 'Files changed during this request. Try again.');
    }
  }
}

async function fileRole(tx: Prisma.TransactionClient, actor: SessionIdentity) {
  const current = await tx.user.findUnique({
    where: { id: actor.id },
    select: { id: true, sessionVersion: true, status: true, role: true },
  });
  if (!current || current.status !== 'ACTIVE' || current.sessionVersion !== actor.sessionVersion) throw new AppError(401, 'Unauthorized');
  return isRoleValid(current.role) ? current.role.name : null;
}

// Editing, deleting, and preparing previews always use the original owner/admin permissions.
export async function accessScope(tx: Prisma.TransactionClient, actor: SessionIdentity) {
  return await fileRole(tx, actor) === 'ADMIN' ? {} : { ownerId: actor.id };
}

type FileRole = Awaited<ReturnType<typeof fileRole>>;

function isFleetStaff(role: FileRole) {
  return role === 'ADMIN' || role === 'DRIVER' || role === 'OPERATOR';
}

function readScope(role: FileRole, actor: SessionIdentity): Prisma.UploadedFileWhereInput {
  if (role === 'ADMIN') return {};
  if (isFleetStaff(role)) return { OR: [{ ownerId: actor.id }, { campaignPublishedAt: { not: null } }] };
  return { ownerId: actor.id };
}

export async function accessibleFile(actor: SessionIdentity, id: string, allowFleetDownload = false) {
  return transaction(async (tx) => {
    const scope = allowFleetDownload ? readScope(await fileRole(tx, actor), actor) : await accessScope(tx, actor);
    const file = await tx.uploadedFile.findFirst({ where: { id, ...scope, deleting: false } });
    if (!file) throw new AppError(404, 'File not found');
    return file;
  });
}

async function probeStoredVideo(provider: FileStorage, key: string, ffprobePath: string) {
  // ffprobe needs a seekable file because many MP4s keep their index at the end,
  // which a pipe cannot reach. Copying through the provider works for any storage.
  const directory = await mkdtemp(join(tmpdir(), 'camioane-probe-'));
  try {
    const path = join(directory, 'upload.mp4');
    await pipeline(await provider.open(key), createWriteStream(path, { flags: 'wx', mode: 0o600 }));
    return await probeVideo(ffprobePath, path);
  } catch (error) {
    if (error instanceof InvalidVideoError) throw new AppError(422, error.message);
    throw error;
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 3 }).catch(() => {
      console.error(`Failed to remove temporary directory ${directory}`);
    });
  }
}

export function createFileService(storage: FileStorageRegistry, ffprobePath: string) {
  return {
    async create(actor: SessionIdentity, upload: StoredUpload, campaignUpload = false) {
      const provider = storage.get(upload.provider);
      try {
        // Reject unreadable videos before saving metadata; the catch deletes the object.
        const video = isVideoMimeType(upload.mimeType) ? await probeStoredVideo(provider, upload.key, ffprobePath) : null;
        const file = await transaction(async (tx) => {
          await accessScope(tx, actor);
          return tx.uploadedFile.create({
            data: {
              ownerId: actor.id,
              campaignUpload,
              storageProvider: upload.provider,
              storageKey: upload.key,
              originalName: upload.originalName,
              mimeType: upload.mimeType,
              size: upload.size,
              durationSeconds: video?.durationSeconds ?? null,
            },
          });
        });
        return publicFile(file);
      } catch (error) {
        await provider.delete(upload.key);
        throw error;
      }
    },

    async list(actor: SessionIdentity, pagination: FilePagination, fleet = false) {
      return transaction(async (tx) => {
        const role = await fileRole(tx, actor);
        if (fleet && !isFleetStaff(role)) throw new AppError(403, 'Fleet staff access is required');
        const where: Prisma.UploadedFileWhereInput = fleet
          ? { deleting: false, campaignPublishedAt: { not: null }, submissions: { some: { status: 'APPROVED' } } }
          : { deleting: false, AND: [readScope(role, actor), { OR: [{ campaignUpload: false }, { campaignPublishedAt: { not: null } }] }] };
        const files = await tx.uploadedFile.findMany({
          where,
          orderBy: [fleet ? { campaignPublishedAt: 'desc' } : { createdAt: 'desc' }, { id: 'desc' }],
          take: pagination.limit,
          skip: pagination.offset,
        });
        const total = await tx.uploadedFile.count({ where });
        return { files: files.map(publicFile), total };
      });
    },

    async download(actor: SessionIdentity, id: string) {
      const file = await accessibleFile(actor, id, true);
      try {
        const body = await storage.get(file.storageProvider).open(file.storageKey);
        return { file: publicFile(file), body };
      } catch (error) {
        if (error instanceof StorageNotFoundError) throw new AppError(404, 'File not found');
        throw error;
      }
    },

    async remove(actor: SessionIdentity, id: string) {
      const file = await transaction(async (tx) => {
        const scope = await accessScope(tx, actor);
        const current = await tx.uploadedFile.findFirst({ where: { id, ...scope } });
        if (!current) throw new AppError(404, 'File not found');
        if (await tx.campaignSubmission.count({ where: { fileId: id } })) throw new AppError(409, 'This file is linked to a campaign and cannot be deleted');
        if (current.deleting) throw new AppError(409, 'File deletion is already in progress');
        const preview = await tx.filePreview.findUnique({ where: { fileId: id } });
        if (preview && ['QUEUED', 'PROCESSING'].includes(preview.status)) throw new AppError(409, 'Video optimization is still in progress');
        await tx.uploadedFile.update({ where: { id }, data: { deleting: true } });
        return current;
      });
      try {
        const preview = await prisma.filePreview.findUnique({ where: { fileId: id } });
        if (preview?.storageProvider && preview.storageKey) await storage.get(preview.storageProvider).delete(preview.storageKey);
        await storage.get(file.storageProvider).delete(file.storageKey);
        await prisma.uploadedFile.delete({ where: { id: file.id } });
      } catch (error) {
        await prisma.uploadedFile.updateMany({ where: { id: file.id }, data: { deleting: false } });
        throw error;
      }
    },
  };
}

export type FileService = ReturnType<typeof createFileService>;
