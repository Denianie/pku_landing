import type { Pokemon } from '@/types/domain';
import { ROLE_COLORS, ROLE_ICON_PATHS, emblemFor } from '@/features/asset-manager/emblem';
import { thumbnailUrl } from '@/features/asset-manager/AssetManager';

/** Artwork per Pokémon id, loaded before drawing (same origin, so the canvas stays exportable). */
type ArtMap = Map<string, HTMLImageElement>;

async function loadArtMap(mons: (Pokemon | undefined)[]): Promise<ArtMap> {
  const map: ArtMap = new Map();
  await Promise.all(
    mons.map(async (p) => {
      const url = p && thumbnailUrl(p);
      if (!url || map.has(p.id)) return;
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
        map.set(p.id, img);
      } catch {
        /* fall back to the emblem */
      }
    }),
  );
  return map;
}

export type ShareImageFormat = 'square' | 'wide';

export interface ShareImageInput {
  format: ShareImageFormat;
  purple: (Pokemon | undefined)[];
  orange: (Pokemon | undefined)[];
  purpleLabel: string;
  orangeLabel: string;
  modeLabel: string;
  roleLabel: (p: Pokemon) => string;
  nameOf: (p: Pokemon) => string;
  footer: string;
  url?: string;
}

const HEAD = '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif';
const BODY = '"Inter Variable", Inter, system-ui, sans-serif';

const TEAM = {
  purple: {
    primary: '#8B5CF6',
    highlight: '#C4B5FD',
    card: '#26203B',
    border: '#60439C',
    bg: '#151124',
  },
  orange: {
    primary: '#F59E0B',
    highlight: '#FCD34D',
    card: '#352819',
    border: '#8A5B23',
    bg: '#201910',
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawRoleIcon(
  ctx: CanvasRenderingContext2D,
  role: Pokemon['role'],
  x: number,
  y: number,
  size: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = ROLE_COLORS[role];
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const d of ROLE_ICON_PATHS[role]) ctx.stroke(new Path2D(d));
  ctx.restore();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  p: Pokemon | undefined,
  team: 'purple' | 'orange',
  x: number,
  y: number,
  size: number,
  input: ShareImageInput,
  art: ArtMap,
) {
  const c = TEAM[team];
  roundRect(ctx, x, y, size, size, size * 0.1);
  ctx.fillStyle = c.card;
  ctx.fill();
  if (p) {
    const e = emblemFor(p);
    const g = ctx.createRadialGradient(
      x + size / 2,
      y + size * 0.45,
      0,
      x + size / 2,
      y + size * 0.45,
      size * 0.6,
    );
    g.addColorStop(0, `hsla(${e.hue}, 70%, 60%, 0.32)`);
    g.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.save();
    roundRect(ctx, x, y, size, size, size * 0.1);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(x, y, size, size);
    ctx.restore();
    const img = art.get(p.id);
    if (img) {
      // Contain-fit inside the tile, feet on a soft floor light.
      const box = size * 0.8;
      const scale = Math.min(box / img.naturalWidth, box / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.save();
      roundRect(ctx, x, y, size, size, size * 0.1);
      ctx.clip();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = size * 0.05;
      ctx.shadowOffsetY = size * 0.03;
      ctx.drawImage(img, x + (size - w) / 2, y + size * 0.94 - h, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 ${Math.round(size * 0.42)}px ${HEAD}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.mono, x + size / 2, y + size * 0.52);
    }
    ctx.font = `500 ${Math.round(size * 0.09)}px ${BODY}`;
    ctx.fillStyle = 'rgba(248,250,252,0.55)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(e.dex, x + size * 0.08, y + size * 0.08);
    if (e.qualifier && !img) {
      ctx.textAlign = 'center';
      ctx.fillText(e.qualifier, x + size / 2, y + size * 0.8);
    }
    drawRoleIcon(ctx, p.role, x + size * 0.74, y + size * 0.07, size * 0.18);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = c.border;
  roundRect(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.1);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `600 ${Math.round(size * 0.13)}px ${HEAD}`;
  ctx.fillText(
    fitText(ctx, p ? input.nameOf(p) : '?', size + 10),
    x + size / 2,
    y + size + size * 0.07,
  );
  if (p) {
    ctx.fillStyle = ROLE_COLORS[p.role];
    ctx.font = `600 ${Math.round(size * 0.085)}px ${BODY}`;
    ctx.fillText(input.roleLabel(p).toUpperCase(), x + size / 2, y + size + size * 0.25);
  }
}

export async function renderShareImage(input: ShareImageInput): Promise<Blob> {
  const W = input.format === 'wide' ? 1200 : 1080;
  const H = input.format === 'wide' ? 630 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  try {
    await Promise.all([
      document.fonts.load(`700 40px ${HEAD}`),
      document.fonts.load(`500 20px ${BODY}`),
    ]);
  } catch {
    /* system font fallback */
  }

  const art = await loadArtMap([...input.purple, ...input.orange]);

  ctx.fillStyle = '#0B0F19';
  ctx.fillRect(0, 0, W, H);
  const glow = (cx: number, cy: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.55);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(W * 0.15, H * 0.25, 'rgba(139,92,246,0.22)');
  glow(W * 0.85, H * 0.8, 'rgba(245,158,11,0.16)');

  const pad = input.format === 'wide' ? 48 : 64;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 ${input.format === 'wide' ? 30 : 40}px ${HEAD}`;
  ctx.fillText('UNITE', pad, pad + 24);
  const w = ctx.measureText('UNITE ').width;
  ctx.fillStyle = '#C4B5FD';
  ctx.fillText('SPIN', pad + w, pad + 24);

  ctx.font = `600 ${input.format === 'wide' ? 18 : 24}px ${BODY}`;
  const modeW = ctx.measureText(input.modeLabel).width + 32;
  roundRect(ctx, W - pad - modeW, pad - 4, modeW, input.format === 'wide' ? 38 : 46, 19);
  ctx.fillStyle = '#1C2639';
  ctx.fill();
  ctx.strokeStyle = '#263247';
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(input.modeLabel, W - pad - modeW / 2, pad + (input.format === 'wide' ? 15 : 19));

  const tile = input.format === 'wide' ? 128 : 150;
  const gap = input.format === 'wide' ? 40 : 34;
  const rowW = tile * 5 + gap * 4;
  const x0 = (W - rowW) / 2;
  const rowH = tile + tile * 0.42;
  const top = input.format === 'wide' ? 130 : 230;
  const vsGap = input.format === 'wide' ? 58 : 110;

  const drawRow = (
    team: 'purple' | 'orange',
    mons: (Pokemon | undefined)[],
    y: number,
    label: string,
  ) => {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = TEAM[team].highlight;
    ctx.font = `700 ${input.format === 'wide' ? 15 : 20}px ${BODY}`;
    ctx.fillText(label.toUpperCase(), x0, y - 12);
    mons.forEach((p, i) => drawTile(ctx, p, team, x0 + i * (tile + gap), y, tile, input, art));
  };
  drawRow('purple', input.purple, top, input.purpleLabel);
  const vsY = top + rowH + vsGap / 2;
  const line = ctx.createLinearGradient(x0, 0, x0 + rowW, 0);
  line.addColorStop(0, 'rgba(139,92,246,0.7)');
  line.addColorStop(0.45, 'rgba(38,50,71,0.4)');
  line.addColorStop(0.55, 'rgba(38,50,71,0.4)');
  line.addColorStop(1, 'rgba(245,158,11,0.7)');
  ctx.fillStyle = line;
  ctx.fillRect(x0, vsY - 1, rowW, 2);
  ctx.fillStyle = '#0B0F19';
  ctx.fillRect(W / 2 - 44, vsY - 20, 88, 40);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 ${input.format === 'wide' ? 26 : 34}px ${HEAD}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', W / 2, vsY + 1);
  drawRow('orange', input.orange, top + rowH + vsGap, input.orangeLabel);

  ctx.fillStyle = '#8593AA';
  ctx.font = `500 ${input.format === 'wide' ? 14 : 18}px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    [input.url, input.footer].filter(Boolean).join('  ·  '),
    W / 2,
    H - (input.format === 'wide' ? 22 : 40),
  );

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
