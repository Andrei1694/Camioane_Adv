import { pipeline } from 'node:stream/promises';
import type { Request, Response } from 'express';
import { AppError } from '../lib/app-error.ts';
import { parseFileId } from '../lib/file-validation.ts';
import type { createFilePreviewService } from '../services/file-preview.service.ts';
import type { UserLocals } from '../types/user.ts';

export function createFilePreviewController(service: ReturnType<typeof createFilePreviewService>) {
  function actor(res: Response<unknown, UserLocals>) {
    if (!res.locals.session) throw new AppError(401, 'Unauthorized');
    return res.locals.session;
  }
  function id(req: Request) {
    if (Object.keys(req.query).length || (req.body && Object.keys(req.body).length)) throw new AppError(400, 'This endpoint accepts no parameters');
    return parseFileId(req.params.id);
  }
  return {
    async ensure(req: Request, res: Response<unknown, UserLocals>) {
      res.status(202).json({ preview: await service.ensure(actor(res), id(req)) });
    },
    async status(req: Request, res: Response<unknown, UserLocals>) {
      res.json({ preview: await service.status(actor(res), id(req)) });
    },
    async download(req: Request, res: Response<unknown, UserLocals>) {
      const result = await service.download(actor(res), id(req));
      if (res.destroyed) { result.body.destroy(); return; }
      res.set({ 'Content-Type': 'video/mp4', 'Content-Length': String(result.size), 'Content-Disposition': 'attachment; filename="preview.mp4"' });
      await pipeline(result.body, res);
    },
  };
}
