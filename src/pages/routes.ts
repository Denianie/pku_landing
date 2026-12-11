/**
 * The site's pages. Each one is its own prerendered HTML (index.html, equipos/index.html,
 * draft/index.html) with its own entry, so the generator's page loads only the generator.
 */
export type PageId = 'home' | 'teams' | 'draft';
export type SubPageId = Exclude<PageId, 'home'>;

export const PAGE_PATH: Record<PageId, string> = {
  home: '/',
  teams: '/equipos/',
  draft: '/draft/',
};

/** Anchors of the single-page era (shared links such as /#equipos) and where they live now. */
export const LEGACY_HASH: Readonly<Record<string, SubPageId>> = {
  '#equipos': 'teams',
  '#draft': 'draft',
};
