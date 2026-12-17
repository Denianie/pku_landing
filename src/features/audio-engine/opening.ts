import { audioEngine } from '@/services/engines';
import { useSettings } from '@/stores/settingsStore';

/**
 * The opening theme (2026-12-17, owner's choice): «Baby Bear» by congusbongus, CC BY 4.0
 * (opengameart.org/content/baby-bear). 28 s: the song's intro joined on the beat to its final
 * chorus and real ending, then EQ, stereo width, room and level for the web (−14 LUFS). Source,
 * licence and treatment: ASSET_LICENSES.md. Two encodings of the same master: Opus (WebM) and AAC
 * (M4A) for browsers without Opus.
 *
 * Browsers only let sound start from a user gesture, so it plays on the visitor's first click, tap
 * or key on the stage page, once per visit (tab session), and only with sound and music on.
 */

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'audio/';
const SESSION_KEY = 'unitespin:opening';

/** The encoding this browser can play: Opus in WebM, else AAC in M4A. */
export function openingThemeUrl(canPlay: (type: string) => string): string {
  return canPlay('audio/webm; codecs="opus"') ? `${BASE}opening.webm` : `${BASE}opening.m4a`;
}

/** True when this visit already heard (or skipped) it; marks the visit otherwise. */
function alreadyPlayed(): boolean {
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return true;
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    /* storage blocked: play it, at most once per page load */
  }
  return false;
}

let started = false;

/** Call from a user gesture. Plays the opening theme once per visit when sound and music are on. */
export function startOpeningTheme(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  const { soundEnabled, music } = useSettings.getState();
  if (!soundEnabled || !music || alreadyPlayed()) return;
  const probe = document.createElement('audio');
  const url = openingThemeUrl((type) => probe.canPlayType(type));
  void audioEngine.unlock().then((ok) => (ok ? audioEngine.playMusic(url) : false));
}
