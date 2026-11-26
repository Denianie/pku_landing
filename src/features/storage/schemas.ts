import * as z from 'zod/mini';
import { POKEMON_ROLES } from '@/types/domain';
import { MODE_IDS, DRAFT_RULE_IDS } from '@/features/team-generator/modes';
import { SUPPORTED_LOCALES } from '@/i18n';

const idList = z.array(z.string().check(z.regex(/^[a-z0-9-]{1,48}$/))).check(z.maxLength(200));
const teamName = z.nullable(z.string().check(z.maxLength(24)));

export const settingsSchema = z.object({
  locale: z.nullable(z.enum(SUPPORTED_LOCALES)),
  soundEnabled: z.boolean(),
  volume: z.number().check(z.gte(0), z.lte(1)),
  hoverSound: z.boolean(),
  speed: z.enum(['cinematic', 'fast', 'instant']),
  motion: z.enum(['system', 'reduce', 'full']),
  allowCrossTeamDuplicates: z.boolean(),
  teamNames: z.object({ purple: teamName, orange: teamName }),
  bannedIds: idList,
  modeId: z.enum(MODE_IDS as [string, ...string[]]),
  draftRuleId: z.nullable(z.enum(DRAFT_RULE_IDS as [string, ...string[]])),
  custom: z.object({
    allowedRoles: z.array(z.enum(POKEMON_ROLES)),
    roleQuotas: z.record(z.string(), z.int().check(z.gte(0), z.lte(5))),
    requiredIds: idList,
    balanceLevel: z.enum(['off', 'normal', 'strict']),
  }),
  streamer: z.boolean(),
});

const roster = z.array(z.string().check(z.regex(/^[a-z0-9-]{1,48}$/))).check(z.length(5));

export const savedResultSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  modeId: z.string(),
  seed: z.string(),
  catalogVersion: z.string(),
  purple: roster,
  orange: roster,
  balanceScore: z.number(),
  balanceLabel: z.string(),
  context: z.record(z.string(), z.string()),
  name: z.optional(z.string().check(z.maxLength(40))),
});

export const historySchema = z.array(savedResultSchema).check(z.maxLength(100));

export const personalStatsSchema = z.object({
  spins: z.int().check(z.gte(0)),
  modes: z.record(z.string(), z.int()),
  pokemon: z.record(z.string(), z.int()),
  firstVisit: z.nullable(z.string()),
  lastVisit: z.nullable(z.string()),
});

export type SavedResult = z.infer<typeof savedResultSchema>;
export type PersonalStats = z.infer<typeof personalStatsSchema>;
