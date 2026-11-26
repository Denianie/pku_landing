import type { LocaleCode, Pokemon, PokemonCatalog, PokemonRole } from '@/types/domain';
import { POKEMON_ROLES } from '@/types/domain';

export class PokemonCatalogService {
  readonly catalog: PokemonCatalog;
  private readonly byId: Map<string, Pokemon>;
  private readonly enabledList: Pokemon[];

  constructor(catalog: PokemonCatalog) {
    this.catalog = catalog;
    this.byId = new Map(catalog.pokemon.map((p) => [p.id, p]));
    this.enabledList = catalog.pokemon.filter((p) => p.enabled);
  }

  get version(): string {
    return this.catalog.version;
  }

  get size(): number {
    return this.enabledList.length;
  }

  all(): readonly Pokemon[] {
    return this.catalog.pokemon;
  }

  enabled(): readonly Pokemon[] {
    return this.enabledList;
  }

  get(id: string): Pokemon | undefined {
    return this.byId.get(id);
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  require(id: string): Pokemon {
    const p = this.byId.get(id);
    if (!p) throw new Error(`Unknown Pokémon id "${id}"`);
    return p;
  }

  byRole(role: PokemonRole): Pokemon[] {
    return this.enabledList.filter((p) => p.role === role);
  }

  roleCounts(): Record<PokemonRole, number> {
    const counts = Object.fromEntries(POKEMON_ROLES.map((r) => [r, 0])) as Record<
      PokemonRole,
      number
    >;
    for (const p of this.enabledList) counts[p.role]++;
    return counts;
  }

  /** Share of enabled Pokémon with a complete official stat chart. */
  statCoverage(): number {
    if (!this.enabledList.length) return 0;
    return this.enabledList.filter((p) => p.stats).length / this.enabledList.length;
  }

  attributeCoverage(
    attr: 'attackType' | 'attackRange' | 'difficulty' | 'recommendedPositions',
  ): number {
    if (!this.enabledList.length) return 0;
    return this.enabledList.filter((p) => p[attr] !== null).length / this.enabledList.length;
  }

  displayName(id: string, locale: LocaleCode): string {
    const p = this.byId.get(id);
    if (!p) return id;
    return p.localizedNames[locale] ?? p.name;
  }
}
