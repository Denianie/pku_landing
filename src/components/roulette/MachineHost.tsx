import type { CSSProperties } from 'react';
import { useSettings } from '@/stores/settingsStore';
import { castOf } from '@/features/hero/castCache';
import { ART_SCALE } from '@/features/hero/stage';

const ART_BASE = (import.meta.env?.BASE_URL ?? '/') + 'pokemon/';

/**
 * Emoji "props" the host acts with (owner's idea, 2026-12-15, after meme cats punching with 👊):
 * the UNITE artwork has no animations of its own, so a fist, hands, a thinking face, a pointing
 * hand… travel with the Pokémon. System emoji (no image assets, no licence); decorative glyphs,
 * not language-dependent text, so they live here rather than in the locales.
 */
const PROPS = [
  // one fist and one burst per row: at fast speed the two strikes are 0.12 s apart
  ['fist-up', '👊'],
  ['fist-down', '👊'],
  ['burst-up', '💥'],
  ['burst-down', '💥'],
  ['think', '🤔'],
  ['hand-l', '🖐️'],
  ['hand-r', '🖐️'],
  ['point', '👉'],
  ['sparkle', '✨'],
  // the verdict on the result's balance (TeamBalancer label): very even 😬, lopsided 😮
  ['close', '😬'],
  ['lopsided', '😮'],
] as const;

/**
 * The mode's stage Pokémon, in the VS spot between the two rows during full spins (2026-12-15):
 * it punches up into the purple row and then down on the orange one, and each strike starts that
 * team's reels (the timeline's team:windup / team:launch). Inside the machine on purpose: the
 * GENERATE scroll puts the machine's top edge at the top of the screen. Hidden at rest; driven
 * imperatively by hostRig.ts. Decorative: the strikes are also in the sound and the panel jolts.
 */
export function MachineHost() {
  const modeId = useSettings((s) => s.modeId);
  const id = castOf(modeId).center;
  // same optical size as on the stage (Sirfetch'd's leek leaves its body small in the frame)
  const k = ART_SCALE[id];
  return (
    <div className="machine-host" aria-hidden="true">
      <div className="machine-host-bob" style={k ? ({ '--art-k': k } as CSSProperties) : undefined}>
        <img
          src={`${ART_BASE}${id}-thumb.webp`}
          alt=""
          draggable={false}
          decoding="async"
          loading="lazy"
          fetchPriority="low"
        />
      </div>
      {PROPS.map(([name, glyph]) => (
        <span key={name} className="host-prop" data-prop={name}>
          {glyph}
        </span>
      ))}
    </div>
  );
}
