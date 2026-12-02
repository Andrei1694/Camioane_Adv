import { Router, json } from 'express';
import { authenticate, requireAdmin } from '../middleware/authenticate.ts';
import { parseSubmission, parseSubmissionQuote } from '../lib/submission-validation.ts';
import { parseFilePagination, parseFileId } from '../lib/file-validation.ts';
import { createSubmission, quoteSubmission, listSubmissions, getSubmission } from '../services/submission.service.ts';
import { AppError } from '../lib/app-error.ts';
import type { UserLocals } from '../types/user.ts';
import type { Response } from 'express';
function actor(res: Response<unknown, UserLocals>) {
  if (!res.locals.session) throw new AppError(401, 'Unauthorized');
  return res.locals.session;
}
export function createSubmissionRouter() {
  const router = Router();
  const body = json({ limit: '16kb' });
  router.use((req, res, next) => { res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); next(); });
  router.use(authenticate);
  router.post('/quote', body, async (req, res) => { res.json({ quote: await quoteSubmission(actor(res), parseSubmissionQuote(req.body)) }); });
  router.post('/', body, async (req, res) => { res.status(201).json({ campaign: await createSubmission(actor(res), parseSubmission(req.body)) }); });
  router.get('/admin', requireAdmin, async (req, res) => { const p = parseFilePagination(req.query); res.json(await listSubmissions(actor(res), p.limit, p.offset, true)); });
  router.get('/', async (req, res) => { const p = parseFilePagination(req.query); res.json(await listSubmissions(actor(res), p.limit, p.offset)); });
  router.get('/:id', async (req, res) => { res.json({ campaign: await getSubmission(actor(res), parseFileId(req.params.id)) }); });
  return router;
}
