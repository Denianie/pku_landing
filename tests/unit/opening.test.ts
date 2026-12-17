/**
 * The opening theme's file choice (features/audio-engine/opening.ts) and its assets on disk.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { openingThemeUrl } from '@/features/audio-engine/opening';
import { DEFAULT_SETTINGS } from '@/stores/settingsStore';

describe('opening theme', () => {
  it('plays Opus where the browser can, AAC elsewhere', () => {
    expect(openingThemeUrl((t) => (t.includes('opus') ? 'probably' : ''))).toMatch(
      /audio\/opening\.webm$/,
    );
    expect(openingThemeUrl(() => '')).toMatch(/audio\/opening\.m4a$/);
  });

  it('both encodings are there and stay light (< 700 KB)', () => {
    for (const f of ['public/audio/opening.webm', 'public/audio/opening.m4a']) {
      expect(existsSync(f)).toBe(true);
      expect(statSync(f).size).toBeLessThan(700 * 1024);
    }
  });

  it('is on by default (it still waits for the first interaction, with sound on)', () => {
    expect(DEFAULT_SETTINGS.music).toBe(true);
  });
});
