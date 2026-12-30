import { TAIL, brightness, climb, glow, sparkAt, type Shell } from '@/features/hero/fireworks';

/**
 * Draws a shell of features/hero/fireworks.ts on a 2D canvas whose units are design px: its climb as a
 * thin golden trail, the soft light of the burst on the sky, and every spark as a tapering streak with
 * a bright head. All the sparks of a colour go in one path, so a shell costs a handful of strokes a
 * frame however many sparks it has.
 */
const lights = new Map<string, HTMLCanvasElement>();
const lightOf = (color: string) => {
  let c = lights.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `${color}cc`);
    grad.addColorStop(0.35, `${color}55`);
    grad.addColorStop(1, `${color}00`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    lights.set(color, c);
  }
  return c;
};

export function drawShell(g: CanvasRenderingContext2D, s: Shell): void {
  g.lineCap = 'round';
  if (s.age < s.rise) {
    // climbing: a spark with a tail that thins out
    const k = s.age / s.rise;
    const head = climb(s, k);
    for (const [back, width, alpha] of [
      [0.16, 1.6, 0.3],
      [0.08, 2.4, 0.6],
    ] as const) {
      const tail = climb(s, Math.max(0, k - back));
      g.globalAlpha = alpha * (1 - k * 0.5);
      g.strokeStyle = '#ffd9a0';
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(tail.x, tail.y);
      g.lineTo(head.x, head.y);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#fff6e0';
    g.beginPath();
    g.arc(head.x, head.y, 2.4, 0, Math.PI * 2);
    g.fill();
    return;
  }
  const t = s.age - s.rise;
  const shine = glow(s);
  if (shine > 0.02) {
    const r = s.size * 2.1;
    g.globalAlpha = 0.72 * shine;
    g.drawImage(lightOf(s.colors[0]), s.x - r, s.y - r, 2 * r, 2 * r);
  }
  const tau = TAIL[s.bloom] * Math.min(1, 0.35 + t);
  // white-hot at first
  const hot = Math.max(0, 1 - t / 0.32);
  // (square ends: at three pixels wide nobody sees the difference, and round ones cost several times
  // more to draw)
  g.lineCap = 'butt';
  for (const second of [false, true]) {
    const color = second ? s.colors[1] : s.colors[0];
    // while every spark is at its brightest, one path; as they fade, two, by the life they have left
    const sets = t < 0.55 ? 1 : 2;
    for (let set = 0; set < sets; set++) {
      let light = 0;
      let n = 0;
      const tails = new Path2D();
      const heads = new Path2D();
      for (let i = set; i < s.sparks.length; i += sets) {
        const p = s.sparks[i]!;
        if (p.second !== second) continue;
        const b = brightness(p.life, t);
        if (b <= 0) continue;
        // near the end they flicker, each at its own pace
        if (b < 0.7 && Math.sin((t + p.flicker) * 38) < -0.2) continue;
        light += b;
        n++;
        const a = sparkAt(s.bloom, p, t);
        const z = sparkAt(s.bloom, p, Math.max(0, t - tau));
        const m = sparkAt(s.bloom, p, Math.max(0, t - tau * 0.45));
        tails.moveTo(s.x + z.x, s.y + z.y);
        tails.lineTo(s.x + m.x, s.y + m.y);
        heads.moveTo(s.x + m.x, s.y + m.y);
        heads.lineTo(s.x + a.x, s.y + a.y);
      }
      if (!n) continue;
      const alpha = light / n;
      g.strokeStyle = color;
      g.globalAlpha = 0.5 * alpha;
      g.lineWidth = 2;
      g.stroke(tails);
      g.globalAlpha = alpha;
      g.lineWidth = second ? 2.7 : 3.4;
      g.stroke(heads);
      if (hot > 0) {
        g.globalAlpha = hot;
        g.strokeStyle = '#ffffff';
        g.stroke(heads);
      }
    }
  }
  g.globalAlpha = 1;
}
