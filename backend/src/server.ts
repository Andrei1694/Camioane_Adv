import app from './app.ts';
import { createFileStorage, loadFileConfig } from './config/files.ts';
import { checkFfprobe, runMediaTool } from './lib/ffmpeg.ts';
import { createFilePreviewWorker } from './services/file-preview.worker.ts';
import { prisma } from './lib/prisma.ts';

const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

// MP4 uploads depend on ffprobe, so fail at startup rather than on the first video.
// Prisma connects lazily, so there is nothing to disconnect yet.
try {
  await checkFfprobe(loadFileConfig().ffprobePath);
  const version = await runMediaTool(loadFileConfig().ffmpegPath, ['-version'], 10_000);
  if (!version.startsWith('ffmpeg version')) throw new Error('Not FFmpeg');
} catch {
  console.error('FFmpeg tools could not run. Install FFmpeg, or set FFMPEG_PATH and FFPROBE_PATH.');
  process.exit(1);
}

try {
  await prisma.$queryRaw`SELECT 1`;
  console.log('Connected to PostgreSQL.');
  const config = loadFileConfig();
  const previews = createFilePreviewWorker(createFileStorage(config), config);

  const server = app.listen(port, (error) => {
    // Express 5 also calls this on failure; the 'error' handler below reports it.
    if (error) return;
    console.log(`Camioane API listening on http://localhost:${port}`);
    previews.start();
  });

  server.on('error', async (error) => {
    console.error('HTTP server failed:', error.message);
    process.exitCode = 1;
    await previews.stop();
    await prisma.$disconnect();
  });

  let shuttingDown = false;

  function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    const stopped = previews.stop();

    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();

    server.close(async () => {
      try {
        await stopped;
        await prisma.$disconnect();
      } catch {
        console.error('Failed to close the PostgreSQL connection.');
        process.exitCode = 1;
      } finally {
        clearTimeout(timeout);
      }
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  console.error('PostgreSQL connection failed. Check DATABASE_URL and confirm the database is running.');
  process.exitCode = 1;
  await prisma.$disconnect();
}
