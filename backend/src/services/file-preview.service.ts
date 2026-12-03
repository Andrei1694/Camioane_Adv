import type { FilePreview } from '../generated/prisma/client.ts';
import { AppError } from '../lib/app-error.ts';
import { prisma } from '../lib/prisma.ts';
import { isVideoMimeType } from '../lib/file-validation.ts';
import type { FileStorageRegistry } from '../storage/file-storage.ts';
import type { SessionIdentity } from '../types/user.ts';
import { accessibleFile, accessScope } from './file.service.ts';

function publicPreview(preview: FilePreview) {
  return { fileId: preview.fileId, status: preview.status, progress: preview.progress,
    size: preview.status === 'READY' ? preview.size : null,
    errorCode: preview.errorCode,
    downloadUrl: preview.status === 'READY' ? `/files/${preview.fileId}/preview/download` : null };
}

export function createFilePreviewService(storage: FileStorageRegistry) {
  return {
    async ensure(actor: SessionIdentity, id: string) {
      // Creation and deletion serialize on the original row: no orphan jobs.
      const preview = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "UploadedFile" WHERE id = ${id}::uuid FOR UPDATE`;
        const scope = await accessScope(tx, actor);
        const current = await tx.uploadedFile.findFirst({ where: { id, ...scope } });
        if (!current || current.deleting) throw new AppError(404, 'File not found');
        if (!isVideoMimeType(current.mimeType) || !current.durationSeconds) throw new AppError(422, 'Only readable MP4 or MOV videos can be optimized');
        return tx.filePreview.upsert({ where: { fileId: id }, update: {}, create: { fileId: id } });
      });
      return publicPreview(preview);
    },
    async status(actor: SessionIdentity, id: string) {
      await accessibleFile(actor, id);
      const preview = await prisma.filePreview.findUnique({ where: { fileId: id } });
      if (!preview) throw new AppError(404, 'Preview not found');
      return publicPreview(preview);
    },
    async download(actor: SessionIdentity, id: string) {
      await accessibleFile(actor, id);
      const preview = await prisma.filePreview.findUnique({ where: { fileId: id } });
      if (!preview || preview.status !== 'READY' || !preview.storageProvider || !preview.storageKey || !preview.size) throw new AppError(409, 'Preview is not ready');
      return { size: preview.size, body: await storage.get(preview.storageProvider).open(preview.storageKey) };
    },
  };
}
