import type { Picture } from './studio.ts';

/**
 * The artwork's thin outline, in a deep tone of whatever it borders (`r` px wide; `ink`: how much of each
 * channel stays).
 */
export function outlined(
  { data, width, height }: Picture,
  r: number,
  ink: readonly [number, number, number] = [0.36, 0.3, 0.42],
): Picture {
  const out = Buffer.from(data);
  const R = Math.ceil(r) + 1;
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const k = (j * width + i) * 4;
      const a = data[k + 3]! / 255;
      if (a > 0.99) continue;
      let near = 1e9;
      let at = -1;
      for (let v = Math.max(0, j - R); v <= Math.min(height - 1, j + R); v++)
        for (let u = Math.max(0, i - R); u <= Math.min(width - 1, i + R); u++) {
          const q = (v * width + u) * 4;
          if (data[q + 3]! < 128) continue;
          const d = Math.hypot(u - i, v - j);
          if (d < near) {
            near = d;
            at = q;
          }
        }
      if (at < 0) continue;
      const line = Math.min(1, Math.max(0, r + 0.5 - near));
      const alpha = a + line * (1 - a);
      if (alpha <= 0) continue;
      for (let c = 0; c < 3; c++)
        out[k + c] = Math.round(
          (data[k + c]! * a + data[at + c]! * ink[c]! * line * (1 - a)) / alpha,
        );
      out[k + 3] = Math.round(alpha * 255);
    }
  return { data: out, width, height };
}
