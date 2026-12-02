import { spawn } from 'node:child_process';

/** A silent, bounded-resolution H.264 proxy; original bytes remain untouched. */
export async function encodePreview(command: string, input: string, output: string, duration: number,
  signal: AbortSignal, progress: (percent: number) => void, colorTransfer?: string) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(20 * 60_000)]);
  const scale = "scale=w='min(960,iw)':h='min(540,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2";
  const hdr = colorTransfer === 'smpte2084' || colorTransfer === 'arib-std-b67';
  const filters = [scale, ...(hdr ? ['zscale=t=linear:npl=100', 'format=gbrpf32le', 'zscale=p=bt709',
    'tonemap=tonemap=hable:desat=0', 'zscale=t=bt709:m=bt709:r=tv'] : []), 'setsar=1', 'fps=24', 'format=yuv420p'];
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, [
      '-hide_banner', '-loglevel', 'error', '-nostdin', '-n',
      '-protocol_whitelist', 'file', '-f', 'mp4', '-i', `file:${input}`,
      '-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1',
      '-vf', filters.join(','),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-profile:v', 'main',
      '-maxrate', '900k', '-bufsize', '1800k', '-threads', '2', '-filter_threads', '1',
      '-movflags', '+faststart', '-progress', 'pipe:1', '-nostats', '-f', 'mp4', `file:${output}`,
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], signal: deadline, killSignal: 'SIGKILL' });
    let pending = '';
    let failure: Error | undefined;
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      pending += chunk;
      const lines = pending.split('\n');
      pending = lines.pop()!.slice(-1024);
      for (const line of lines) {
        const match = /^out_time_us=(\d+)/.exec(line);
        if (match) progress(Math.min(99, Math.max(0, Math.floor(Number(match[1]) / 1_000_000 / duration * 100))));
      }
    });
    child.once('error', (error) => { failure = error; });
    // Wait for process exit before callers clean the temporary files on Windows.
    child.once('close', (code) => {
      if (failure || code !== 0) reject(failure ?? new Error('Preview encoding failed'));
      else resolve();
    });
  });
}
