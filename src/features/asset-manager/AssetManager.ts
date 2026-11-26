import type { Pokemon } from '@/types/domain';
import { ROLE_COLORS, emblemFor, roleSymbolId } from './emblem';

/**
 * AssetManager: one rendering contract for Pokémon artwork (when a Pokémon has `thumbnail`) and
 * the original emblem (fallback). Reel cells are painted imperatively (no React per frame).
 * Artwork is shown only once decoded, so a moving reel never flashes an empty cell: until then the
 * emblem is painted, and listeners are notified when the image becomes ready.
 */
const BASE = (import.meta.env?.BASE_URL ?? '/') + 'pokemon/';
const decoded = new Set<string>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<(url: string) => void>();

export function thumbnailUrl(p: Pokemon): string | null {
  return p.thumbnail ? BASE + p.thumbnail : null;
}
export function imageUrl(p: Pokemon): string | null {
  return p.image ? BASE + p.image : null;
}

/**
 * 'thumb' (≤ 384 px) for settled cards; 'spin' (≤ 200 px, ~8 KB) only while a reel moves — the
 * per-frame image swaps then decode ~4× fewer pixels. The spin file is implied by the thumbnail.
 */
export type ArtVariant = 'thumb' | 'spin';

/**
 * Variant for settled cards. Cards are ≤ ~170 CSS px wide, so on 1× screens the 200 px spin image
 * already covers them: using it avoids drawing a 384 px image at ~0.4× (a mip-mapped path whose GPU
 * shaders compile on first use and hitched the first reveal) and halves decode work. 2× screens get
 * the 384 px thumbnail.
 */
export const SETTLED_VARIANT: ArtVariant =
  typeof window !== 'undefined' && (window.devicePixelRatio || 1) > 1.25 ? 'thumb' : 'spin';

export function artUrl(p: Pokemon, variant: ArtVariant = 'thumb'): string | null {
  if (!p.thumbnail) return null;
  return variant === 'spin' ? `${BASE}${p.id}-spin.webp` : BASE + p.thumbnail;
}

export function isArtReady(p: Pokemon, variant: ArtVariant = 'thumb'): boolean {
  const url = artUrl(p, variant);
  return !!url && decoded.has(url);
}

export function onArtReady(cb: (url: string) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Starts (or joins) the download + decode of a Pokémon's artwork. Never rejects. */
export function loadArt(p: Pokemon | undefined, variant: ArtVariant = 'thumb'): Promise<void> {
  const url = p && artUrl(p, variant);
  if (!url || decoded.has(url) || typeof Image === 'undefined') return Promise.resolve();
  let job = pending.get(url);
  if (!job) {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    job = img
      .decode()
      .then(() => {
        decoded.add(url);
        for (const l of listeners) l(url);
      })
      .catch(() => undefined)
      .finally(() => pending.delete(url));
    pending.set(url, job);
  }
  return job;
}

/** Decode the artwork a spin will show (bounded wait; late ones fall back gracefully). */
export async function preload(
  items: readonly (readonly [Pokemon | undefined, ArtVariant])[],
  timeoutMs = 600,
): Promise<void> {
  const jobs = items.map(([p, v]) => loadArt(p, v));
  await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, timeoutMs))]);
}

export interface CellRefs {
  root: HTMLElement;
  img: HTMLImageElement;
  emblem: HTMLElement;
  mono: HTMLElement;
  dex: HTMLElement;
  qual: HTMLElement;
  use: SVGUseElement;
  current: string | null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Builds the cell DOM once; subsequent paints only touch text, attributes and CSS variables. */
export function createCell(root: HTMLElement): CellRefs {
  root.replaceChildren();
  const art = document.createElement('div');
  art.className = 'art';
  const img = document.createElement('img');
  img.className = 'art-img';
  img.alt = '';
  img.decoding = 'async';
  img.hidden = true;
  img.draggable = false;
  const emblem = document.createElement('div');
  emblem.className = 'emblem';
  const dex = document.createElement('span');
  dex.className = 'emblem-dex';
  const mono = document.createElement('span');
  mono.className = 'emblem-mono';
  const qual = document.createElement('span');
  qual.className = 'emblem-qual';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'emblem-role');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  svg.appendChild(use);
  emblem.append(dex, mono, qual, svg);
  art.append(img, emblem);
  root.appendChild(art);
  return { root, img, emblem, mono, dex, qual, use, current: null };
}

export interface PaintOptions {
  /** Start loading the artwork if it isn't ready yet (off for idle warm-up painting). */
  load?: boolean;
  /** Preferred variant; falls back to the other decoded variant, then to the emblem. */
  variant?: ArtVariant;
}

export function paintCell(
  cell: CellRefs,
  p: Pokemon | null | undefined,
  emptyGlyph = '?',
  { load = true, variant = SETTLED_VARIANT }: PaintOptions = {},
): void {
  const other: ArtVariant = variant === 'spin' ? 'thumb' : 'spin';
  const use: ArtVariant | null = !p
    ? null
    : isArtReady(p, variant)
      ? variant
      : isArtReady(p, other)
        ? other
        : null;
  const key = p ? `${p.id}:${use ?? 'emblem'}` : `empty:${emptyGlyph}`;
  if (load && p && use !== variant) void loadArt(p, variant);
  if (cell.current === key) return;
  cell.current = key;
  if (!p) {
    cell.img.hidden = true;
    cell.emblem.hidden = false;
    cell.emblem.dataset.mode = 'empty';
    cell.mono.textContent = emptyGlyph;
    cell.dex.textContent = '';
    cell.qual.textContent = '';
    cell.use.removeAttribute('href');
    return;
  }
  const e = emblemFor(p);
  cell.emblem.hidden = false;
  cell.emblem.style.setProperty('--hue', String(e.hue));
  cell.emblem.style.setProperty('--role-color', ROLE_COLORS[p.role]);
  cell.dex.textContent = e.dex;
  cell.use.setAttribute('href', `#${roleSymbolId(p.role)}`);
  if (use) {
    // Artwork + the tile's identity overlay (dex number, role glyph).
    cell.img.src = artUrl(p, use)!;
    cell.img.hidden = false;
    cell.emblem.dataset.mode = 'art';
    cell.mono.textContent = '';
    cell.qual.textContent = '';
    return;
  }
  cell.img.hidden = true;
  cell.emblem.dataset.mode = 'emblem';
  cell.mono.textContent = e.mono;
  cell.qual.textContent = e.qualifier ?? '';
}
