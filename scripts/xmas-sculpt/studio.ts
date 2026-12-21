import { cpus } from 'node:os';
import { resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';
import type { Shot } from './render.ts';
import type { Job, Subject } from './worker.ts';

/** Renders shots on all but two cores. Pixels come back as straight-alpha 8-bit sRGB (RGBA). */
export interface Picture {
  data: Buffer;
  width: number;
  height: number;
}

export async function openStudio() {
  const bundle = await build({
    entryPoints: [resolve(import.meta.dirname, 'worker.ts')],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: 'node22',
    write: false,
    logLevel: 'error',
  });
  const code = bundle.outputFiles[0]!.text;
  const workers = Array.from(
    { length: Math.max(1, cpus().length - 2) },
    () => new Worker(code, { eval: true }),
  );
  const idle = [...workers];
  const queue: { job: Job; done: (rows: Float32Array) => void; fail: (e: Error) => void }[] = [];
  const pump = () => {
    while (idle.length && queue.length) {
      const w = idle.pop()!;
      const q = queue.shift()!;
      const ok = (m: { rows: Float32Array }) => {
        w.off('error', bad);
        idle.push(w);
        q.done(m.rows);
        pump();
      };
      const bad = (e: Error) => q.fail(e);
      w.once('message', ok);
      w.once('error', bad);
      w.postMessage(q.job);
    }
  };
  let id = 0;
  const srgb = (c: number) =>
    Math.round(
      255 * Math.min(1, c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055),
    );
  return {
    async shoot(subject: Subject, shot: Shot): Promise<Picture> {
      const width = Math.round(shot.w * shot.scale);
      const height = Math.round(shot.h * shot.scale);
      const data = Buffer.alloc(width * height * 4);
      const step = 12;
      const tasks: Promise<void>[] = [];
      for (let from = 0; from < height; from += step) {
        const to = Math.min(height, from + step);
        tasks.push(
          new Promise<Float32Array>((done, fail) => {
            queue.push({ job: { id: id++, subject, shot, from, to }, done, fail });
          }).then((rows) => {
            for (let i = 0; i < rows.length; i += 4) {
              const k = from * width * 4 + i;
              data[k] = srgb(rows[i]!);
              data[k + 1] = srgb(rows[i + 1]!);
              data[k + 2] = srgb(rows[i + 2]!);
              data[k + 3] = Math.round(255 * rows[i + 3]!);
            }
          }),
        );
      }
      pump();
      await Promise.all(tasks);
      return { data, width, height };
    },
    close: () => Promise.all(workers.map((w) => w.terminate())),
  };
}
