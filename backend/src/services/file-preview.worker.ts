import { randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { loadFileConfig } from '../config/files.ts';
import { probeVideo } from '../lib/ffmpeg.ts';
import { prisma } from '../lib/prisma.ts';
import { encodePreview } from '../lib/video-preview.ts';
import type { FileStorageRegistry } from '../storage/file-storage.ts';

const leaseMs = 45_000;

/** One encoder per API process; database leases coordinate multiple replicas. */
export function createFilePreviewWorker(storage: FileStorageRegistry, config: ReturnType<typeof loadFileConfig>) {
  const shutdown = new AbortController();
  let running: Promise<void> | undefined;

  async function processNext() {
    const now = new Date();
    const candidate = await prisma.filePreview.findFirst({
      where: { file: { deleting: false }, OR: [{ status: 'QUEUED' }, { status: 'PROCESSING', leaseUntil: { lt: now } }] },
      orderBy: { createdAt: 'asc' }, include: { file: true },
    });
    if (!candidate) return;
    const runId = randomUUID();
    const key = randomUUID();
    const provider = storage.uploadStorage;
    const claimed = await prisma.filePreview.updateMany({
      where: { fileId: candidate.fileId, status: candidate.status, runId: candidate.runId, leaseUntil: candidate.leaseUntil },
      data: { status: 'PROCESSING', progress: 0, attempts: { increment: 1 }, runId,
        leaseUntil: new Date(Date.now() + leaseMs), storageProvider: provider.name, storageKey: key, errorCode: null },
    });
    if (!claimed.count) return;
    const owner = { fileId: candidate.fileId, runId, status: 'PROCESSING' as const };
    const cancelled = new AbortController();
    const signal = AbortSignal.any([shutdown.signal, cancelled.signal]);
    let percent = 0;
    let renewing = false;
    const heartbeat = setInterval(async () => {
      if (renewing) return;
      renewing = true;
      try {
        const renewed = await prisma.filePreview.updateMany({ where: owner,
          data: { progress: percent, leaseUntil: new Date(Date.now() + leaseMs) } });
        if (!renewed.count) cancelled.abort();
      } catch { cancelled.abort(); }
      finally { renewing = false; }
    }, 1000);
    let directory: string | undefined;
    let published = false;
    try {
      // Remove an abandoned attempt's derivative, never the source file.
      if (candidate.storageProvider && candidate.storageKey) await storage.get(candidate.storageProvider).delete(candidate.storageKey);
      if (candidate.attempts >= 3) throw new Error('Preview retry limit reached');
      directory = await mkdtemp(join(tmpdir(), 'camioane-preview-'));
      const input = join(directory, 'input.mp4');
      const output = join(directory, 'preview.mp4');
      await pipeline(await storage.get(candidate.file.storageProvider).open(candidate.file.storageKey),
        createWriteStream(input, { flags: 'wx', mode: 0o600 }), { signal });
      const duration = candidate.file.durationSeconds;
      if (!duration) throw new Error('Missing source duration');
      const sourceInfo = await probeVideo(config.ffprobePath, input);
      await encodePreview(config.ffmpegPath, input, output, duration, signal, (value) => { percent = value; }, sourceInfo.colorTransfer);
      signal.throwIfAborted();
      const info = await probeVideo(config.ffprobePath, output);
      const size = (await stat(output)).size;
      // A truncated proxy must never be shown as a complete advertisement.
      if (Math.abs(info.durationSeconds - duration) > 1 || size <= 0 || size > 2147483647
        || info.codec !== 'h264' || info.width > 960 || info.height > 540) throw new Error('Invalid preview output');
      await provider.put({ key, body: createReadStream(output), contentType: 'video/mp4', signal });
      signal.throwIfAborted();
      const ready = await prisma.filePreview.updateMany({ where: owner, data: {
        status: 'READY', progress: 100, leaseUntil: null, runId: null,
        size, width: info.width, height: info.height, durationSeconds: info.durationSeconds,
      } });
      published = ready.count > 0;
    } catch {
      const retry = shutdown.signal.aborted || cancelled.signal.aborted;
      await prisma.filePreview.updateMany({ where: owner, data: {
        status: retry ? 'QUEUED' : 'FAILED', progress: 0,
        errorCode: retry ? null : 'OPTIMIZATION_FAILED', leaseUntil: null, runId: null,
      } }).catch(() => { /* An expired lease is recovered by the next worker. */ });
    } finally {
      clearInterval(heartbeat);
      if (!published) {
        // A commit can succeed even if its acknowledgement is lost. Never delete
        // a READY proxy on that ambiguous failure; leave it for DB reconciliation.
        const current = await prisma.filePreview.findUnique({ where: { fileId: candidate.fileId } }).catch(() => undefined);
        if (current !== undefined && !(current?.status === 'READY' && current.storageKey === key)) await provider.delete(key).catch(() => {});
      }
      if (directory) await rm(directory, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
    }
  }

  async function loop() {
    while (!shutdown.signal.aborted) {
      await processNext().catch(() => { /* Database outages leave durable jobs for a later poll. */ });
      if (!shutdown.signal.aborted) await new Promise<void>((resolve) => {
        function done() { clearTimeout(timer); shutdown.signal.removeEventListener('abort', done); resolve(); }
        const timer = setTimeout(done, 1000);
        shutdown.signal.addEventListener('abort', done, { once: true });
      });
    }
  }
  return {
    start() { running ??= loop(); },
    async stop() { shutdown.abort(); await running; },
  };
}
