import { Router } from 'express';
import { createFilePreviewController } from '../controllers/file-preview.controller.ts';
import { createFilePreviewService } from '../services/file-preview.service.ts';
import { createFileController } from '../controllers/file.controller.ts';
import { fileUploadTypes, videoUploadTypes } from '../lib/file-validation.ts';
import { authenticate } from '../middleware/authenticate.ts';
import { createUploadMiddleware } from '../middleware/upload.ts';
import { createFileService } from '../services/file.service.ts';
import type { FileStorageRegistry } from '../storage/file-storage.ts';

export function createFileRouter(storage: FileStorageRegistry, maxFileSize: number, ffprobePath: string) {
  const router = Router();
  const controller = createFileController(createFileService(storage, ffprobePath));
  router.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  router.use(authenticate);
  const previews = createFilePreviewController(createFilePreviewService(storage));
  router.post('/:id/preview', previews.ensure);
  router.get('/:id/preview', previews.status);
  router.get('/:id/preview/download', previews.download);
  router.post('/', createUploadMiddleware(storage.uploadStorage, maxFileSize, { accept: fileUploadTypes }), controller.create);
  router.post('/campaign', createUploadMiddleware(storage.uploadStorage, maxFileSize, { accept: videoUploadTypes }), controller.createCampaignVideo);
  router.get('/fleet', controller.fleet);
  router.get('/', controller.list);
  router.get('/:id/download', controller.download);
  router.delete('/:id', controller.remove);
  return router;
}
