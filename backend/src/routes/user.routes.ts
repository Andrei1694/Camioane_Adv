import { isIP } from 'node:net';
import { json, Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { createAvatarController } from '../controllers/avatar.controller.ts';
import * as billing from '../controllers/billing.controller.ts';
import * as billingProfiles from '../controllers/billing-profile.controller.ts';
import { create, createRemoveUser, list, login, me, mobileLogin, mobileLogout, mobileRefresh, register, update, saveSelfProfile } from '../controllers/user.controller.ts';
import { avatarMaxUploadBytes, renderAvatar } from '../lib/avatar-image.ts';
import { imageUploadTypes } from '../lib/file-validation.ts';
import { authenticate, requireAdmin, requireSelfOrAdmin } from '../middleware/authenticate.ts';
import { createUploadMiddleware } from '../middleware/upload.ts';
import { createAvatarService } from '../services/avatar.service.ts';
import type { FileStorageRegistry } from '../storage/file-storage.ts';

export function createUserRouter(storage: FileStorageRegistry, clientIpHeader: string | null = null) {
  const router = Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many authentication requests. Try again later.' },
    ...(clientIpHeader ? {
      keyGenerator: (req) => {
        const value = req.get(clientIpHeader);
        return ipKeyGenerator(value && isIP(value) ? value : req.ip ?? '');
      },
      validate: { xForwardedForHeader: false },
    } : {}),
  });
  const parseJson = json({ limit: '16kb' });
  const avatars = createAvatarService(storage);
  const avatar = createAvatarController(avatars);
  const parseAvatar = createUploadMiddleware(storage.uploadStorage, avatarMaxUploadBytes, {
    accept: imageUploadTypes,
    transform: renderAvatar,
  });

  router.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });

  router.post('/login', authLimiter, parseJson, login);
  router.post('/mobile/login', authLimiter, parseJson, mobileLogin);
  router.post('/mobile/refresh', parseJson, mobileRefresh);
  router.post('/mobile/logout', parseJson, mobileLogout);
  router.post('/register', authLimiter, parseJson, register);
  router.get('/me', authenticate, me);
  router.put('/me', authenticate, parseJson, saveSelfProfile);
  router.get('/', authenticate, requireAdmin, list);
  router.post('/', authenticate, requireAdmin, parseJson, create);
  router.patch('/:id', authenticate, requireAdmin, parseJson, update);
  router.delete('/:id', authenticate, requireAdmin, createRemoveUser(avatars));
  router.get('/:id/avatar', authenticate, requireSelfOrAdmin, avatar.download);
  router.put('/:id/avatar', authenticate, requireSelfOrAdmin, parseAvatar, avatar.upload);
  router.delete('/:id/avatar', authenticate, requireSelfOrAdmin, avatar.remove);
  router.get('/:id/billing', authenticate, requireSelfOrAdmin, billing.show);
  router.put('/:id/billing', authenticate, requireSelfOrAdmin, parseJson, billing.save);
  router.delete('/:id/billing', authenticate, requireSelfOrAdmin, billing.remove);


  router.get('/:id/billing-profiles', authenticate, requireSelfOrAdmin, billingProfiles.list);
  router.post('/:id/billing-profiles', authenticate, requireSelfOrAdmin, parseJson, billingProfiles.create);
  router.put('/:id/billing-profiles/:profileId', authenticate, requireSelfOrAdmin, parseJson, billingProfiles.update);
  router.delete('/:id/billing-profiles/:profileId', authenticate, requireSelfOrAdmin, parseJson, billingProfiles.remove);

  return router;
}
