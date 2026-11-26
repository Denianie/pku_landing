import * as z from 'zod/mini';
import { POKEMON_ROLES } from '@/types/domain';

const slug = z.string().check(z.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/));
const isoDate = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));

export const statChartSchema = z.object({
  offense: z.number(),
  endurance: z.number(),
  mobility: z.number(),
  scoring: z.number(),
  support: z.number(),
});

export const pokemonSchema = z.object({
  id: slug,
  slug,
  name: z.string().check(z.minLength(1), z.maxLength(40)),
  localizedNames: z.record(z.string(), z.string()),
  role: z.enum(POKEMON_ROLES),
  attackType: z.nullable(z.enum(['Physical', 'Special'])),
  attackRange: z.nullable(z.enum(['Melee', 'Ranged'])),
  difficulty: z.nullable(z.enum(['Novice', 'Intermediate', 'Expert'])),
  stats: z.nullable(statChartSchema),
  recommendedPositions: z.nullable(z.array(z.enum(['Top', 'Jungle', 'Bottom']))),
  dexNumber: z.nullable(z.int().check(z.positive())),
  releaseDate: z.nullable(isoDate),
  image: z.nullable(z.string()),
  thumbnail: z.nullable(z.string()),
  tags: z.array(z.string()),
  enabled: z.boolean(),
  assetSource: z.nullable(z.string()),
  assetLicense: z.nullable(z.string()),
});

export const catalogSchema = z.object({
  version: z.string().check(z.minLength(1)),
  updatedAt: isoDate,
  gameVersion: z.nullable(z.string()),
  statScale: z.nullable(z.object({ min: z.number(), max: z.number() })),
  pokemon: z.array(pokemonSchema),
});

const nullableRate = z.nullable(z.number().check(z.gte(0), z.lte(100)));
const nullableCount = z.nullable(z.int().check(z.gte(0)));

export const competitiveStatsSchema = z.object({
  pokemonId: slug,
  period: z.string(),
  gameVersion: z.nullable(z.string()),
  competitionType: z.enum(['ranked', 'tournament-regional', 'tournament-international']),
  region: z.nullable(z.string()),
  pickRate: nullableRate,
  banRate: nullableRate,
  winRate: nullableRate,
  picks: nullableCount,
  bans: nullableCount,
  matchesAnalyzed: nullableCount,
  source: z.string(),
  updatedAt: isoDate,
});

export const competitiveSnapshotSchema = z.object({
  id: slug,
  period: z.string(),
  startDate: isoDate,
  endDate: isoDate,
  label: z.string(),
  collectedAt: isoDate,
  gameVersion: z.nullable(z.string()),
  competitionType: z.enum(['ranked', 'tournament-regional', 'tournament-international']),
  region: z.nullable(z.string()),
  source: z.string(),
  sourceUrl: z.string(),
  methodology: z.string(),
  limitations: z.string(),
  sampleSize: nullableCount,
  stats: z.array(competitiveStatsSchema),
});
