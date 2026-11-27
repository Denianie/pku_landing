import { catalog } from '@/services/data';
import { createCell, paintCell } from '@/features/asset-manager/AssetManager';

/** Coarse pointers / few cores ⇒ cheaper blur. Decided once. */
export const lowPower =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4);

/** Quantised motion-blur radii (px). Shared with the idle shader pre-warm below. */
export const BLUR_LEVELS = ['', 'blur(0.6px)', 'blur(1.4px)', 'blur(2.2px)'] as const;

/**
 * First-use GPU costs (shader compilation for the blur/rounded-clip/shadow passes, first raster of
 * the spinning styles) cost 100–300 ms per effect on integrated GPUs and would hitch the very first
 * spin. At idle we replay the spin visuals once on a clone of the machine drawn at 0.4 % opacity
 * (below one 8-bit step even over the light pastel page, but still painted, so the shaders
 * compile; no pointer events), so the real first spin runs at steady-state cost.
 * Measured impact: docs/reports/performance-report.md.
 */
let warmed = false;
let cancelWarm: (() => void) | null = null;

export function cancelGpuPrewarm(): void {
  cancelWarm?.();
}

export function prewarmGpu(): void {
  // Touch / low-core devices already use the cheap blur path; skip the extra idle work there.
  if (warmed || typeof document === 'undefined' || lowPower) return;
  const src = document.querySelector<HTMLElement>('.machine');
  if (!src) return;
  warmed = true;
  const rect = src.getBoundingClientRect();
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText = `position:fixed;left:0;top:0;width:${Math.round(rect.width)}px;opacity:0.004;pointer-events:none;z-index:2147483646;`;
  const ghost = src.cloneNode(true) as HTMLElement;
  for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id');
  ghost.dataset.energized = 'true';
  const reels = [...ghost.querySelectorAll<HTMLElement>('.reel')];
  for (const r of reels) r.dataset.state = 'spinning';
  ghost.querySelectorAll<HTMLElement>('.reel-cell').forEach((c, i) => {
    c.hidden = false;
    c.style.transform = `translate3d(0, ${((i % 3) - 1) * 40}%, 0)`;
  });
  const strips = [...ghost.querySelectorAll<HTMLElement>('.reel-strip')];
  // Paint real emblems so every monogram glyph is rasterised once (the catalog is small: ~100).
  const cells = [...ghost.querySelectorAll<HTMLElement>('.reel-cell')].map((el) => createCell(el));
  const all = catalog.enabled();
  let cursor = 0;
  const paintBatch = () => {
    for (const c of cells) paintCell(c, all[cursor++ % all.length], '?', { load: false });
  };
  paintBatch();
  host.appendChild(ghost);
  document.body.appendChild(host);

  // Art path with a local image (no Pokémon download): artwork drawn scaled into the card's art
  // box, under the motion-blur filter (spinning) and later settled with the art-mode styles.
  const icon = `${import.meta.env?.BASE_URL ?? '/'}icons/icon-192.png`;
  const artMode = () =>
    cells.forEach((c) => {
      c.current = null;
      c.img.src = icon;
      c.img.hidden = false;
      c.emblem.dataset.mode = 'art';
    });
  const blur = (f: string) => strips.forEach((s) => (s.style.filter = lowPower ? '' : f));
  const steps: (() => void)[] = [
    // spinning with artwork under each blur level
    () => (artMode(), blur(BLUR_LEVELS[1])),
    () => blur(BLUR_LEVELS[2]),
    () => blur(BLUR_LEVELS[3]),
    // spinning with emblems (glyph raster for every monogram)
    () => (paintBatch(), blur(BLUR_LEVELS[2])),
    paintBatch,
    () => blur(''),
    // reveal (flash + settle) with emblems, then with artwork
    () => reels.forEach((r) => ((r.dataset.state = 'revealed'), (r.dataset.fresh = 'true'))),
    artMode,
  ];
  let i = 0;
  let frame = 0;
  let raf = 0;
  const done = () => {
    cancelAnimationFrame(raf);
    host.remove();
    cancelWarm = null;
  };
  cancelWarm = done;
  const tick = () => {
    if (frame++ % 3 === 0) {
      const step = steps[i++];
      if (!step) return done();
      step();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
