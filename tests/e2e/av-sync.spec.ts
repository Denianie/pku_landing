/**
 * Audio–visual synchronisation + frame-rate measurement of the cinematic spin.
 * Compares, per event, the moment the visual change was drawn (rAF timestamp + one frame of
 * presentation delay) with the moment the scheduled sound is expected to reach the output
 * (AudioContext.getOutputTimestamp mapping). Writes docs/reports/av-sync-report.md.
 *
 * Limits: this measures the engine's scheduling coherence on this machine/browser. It cannot
 * observe the real speaker/display latency of a user's device.
 */
import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setSettings } from './helpers';

interface Visual {
  type: string;
  reel?: number;
  duePerf: number;
  firedPerf: number;
}
interface Audio {
  type: string;
  reel?: number;
  visualPerf: number;
  expectedOutputPerf: number;
  contextTime: number;
}

const RUNS = 5;

test('cinematic spin: audio/visual offset and FPS', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await setSettings(page, { speed: 'cinematic', motion: 'full', soundEnabled: true });
  await page.goto('/?debug=1&no-sw=1');
  // A real visitor reads the hero first; this lets the idle warm-up (JIT + GPU first-use costs) run.
  await page.waitForTimeout(2500);
  const rows: {
    run: number;
    type: string;
    reel: number | null;
    offsetMs: number;
    visualLateMs: number;
  }[] = [];
  const fps: { median: number; p95: number; max: number; frames: number; drops: number }[] = [];
  let ctxInfo = '';

  for (let run = 0; run < RUNS; run++) {
    await page.locator('#cta-main').click();
    await page.waitForFunction(
      () => document.querySelector('#cta-main')?.getAttribute('data-busy') === 'false',
      null,
      { timeout: 15_000 },
    );
    const data = await page.evaluate(() => {
      const d = (
        window as unknown as {
          __UNITE_SPIN_DEBUG__: { visual(): unknown[]; audio(): unknown[]; frames(): number[] };
        }
      ).__UNITE_SPIN_DEBUG__;
      return {
        visual: d.visual() as unknown[],
        audio: d.audio() as unknown[],
        frames: [...d.frames()],
      };
    });
    const visual = data.visual as Visual[];
    const audio = data.audio as Audio[];
    expect(audio.length, 'sounds scheduled').toBeGreaterThan(20);
    const byKey = new Map(
      audio.map((a) => [`${a.type}:${a.reel ?? ''}:${Math.round(a.visualPerf)}`, a]),
    );
    for (const v of visual) {
      if (
        !['reel:stop', 'pokemon:reveal', 'team:complete', 'spin:complete', 'reel:tick'].includes(
          v.type,
        )
      )
        continue;
      const a = byKey.get(`${v.type}:${v.reel ?? ''}:${Math.round(v.duePerf)}`);
      if (!a) continue;
      const drawn = v.firedPerf + 16.7; // presented on the next vsync
      rows.push({
        run,
        type: v.type,
        reel: v.reel ?? null,
        offsetMs: a.expectedOutputPerf - drawn,
        visualLateMs: v.firedPerf - v.duePerf,
      });
    }
    const dts = data.frames
      .slice(1)
      .map((t, i) => t - data.frames[i]!)
      .sort((a, b) => a - b);
    fps.push({
      median: dts[Math.floor(dts.length / 2)]!,
      p95: dts[Math.floor(dts.length * 0.95)]!,
      max: dts.at(-1)!,
      frames: data.frames.length,
      drops: dts.filter((d) => d > 25).length,
    });
    if (!ctxInfo) {
      ctxInfo = await page.evaluate(() => {
        const AC = window.AudioContext;
        return AC
          ? `AudioContext available; sampleRate ${new AC().sampleRate} Hz`
          : 'no AudioContext';
      });
    }
    await page.waitForTimeout(300);
  }

  const abs = rows.map((r) => Math.abs(r.offsetMs)).sort((a, b) => a - b);
  const pct = (p: number) => abs[Math.min(abs.length - 1, Math.floor(abs.length * p))]!;
  const byType = (t: string) => rows.filter((r) => r.type === t).map((r) => Math.abs(r.offsetMs));
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const within50 = abs.filter((x) => x <= 50).length / abs.length;
  const ua = await page.evaluate(() => navigator.userAgent);

  mkdirSync('docs/reports', { recursive: true });
  writeFileSync(
    'docs/reports/av-sync-report.md',
    [
      '# Audio–visual sync & frame-rate report',
      '',
      `Measured by \`npx playwright test tests/e2e/av-sync.spec.ts\` on ${new Date().toISOString().slice(0, 10)} · ${RUNS} cinematic spins at 1440×900 (first spin after 2.5 s idle) · production build · ${ua} · ${ctxInfo}.`,
      '',
      '**Method.** Every sound is scheduled ahead of time on the AudioContext clock from the same timeline the AnimationEngine renders. For each paired event we compare *expected audio output time* (getOutputTimestamp mapping) with *visual presentation time* (rAF timestamp of the frame that drew the change + 16.7 ms).',
      '',
      '## Offsets (|audio − visual|)',
      '',
      `| events | mean | median | p95 | max | ≤ 50 ms |`,
      `|---:|---:|---:|---:|---:|---:|`,
      `| ${abs.length} | ${mean(abs).toFixed(1)} ms | ${pct(0.5).toFixed(1)} ms | ${pct(0.95).toFixed(1)} ms | ${abs.at(-1)!.toFixed(1)} ms | ${(within50 * 100).toFixed(1)} % |`,
      '',
      '| event type | n | mean |',
      '|---|---:|---:|',
      ...['reel:tick', 'reel:stop', 'pokemon:reveal', 'team:complete', 'spin:complete'].map(
        (t) => `| ${t} | ${byType(t).length} | ${mean(byType(t)).toFixed(1)} ms |`,
      ),
      '',
      '## Frame pacing (per spin)',
      '',
      '| run | frames | median Δt | p95 Δt | max Δt | frames > 25 ms |',
      '|---:|---:|---:|---:|---:|---:|',
      ...fps.map(
        (f, i) =>
          `| ${i + 1} | ${f.frames} | ${f.median.toFixed(1)} ms | ${f.p95.toFixed(1)} ms | ${f.max.toFixed(1)} ms | ${f.drops} |`,
      ),
      '',
      '## Limits',
      '',
      '- Headless/automated Chrome on a developer machine; real devices add display and Bluetooth/speaker latency the browser cannot observe.',
      '- `getOutputTimestamp()` is what the engine itself uses, so this verifies scheduling coherence, not acoustic ground truth. A microphone + high-speed-camera test on target devices is still pending (see TASKS.md).',
      '',
    ].join('\n'),
  );
  expect(within50).toBeGreaterThan(0.9);
});
