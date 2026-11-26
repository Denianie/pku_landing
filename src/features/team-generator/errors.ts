export type GenerationErrorCode =
  | 'insufficient-pool'
  | 'mode-unavailable'
  | 'invalid-config'
  | 'invalid-lock'
  | 'swap-violates-mode'
  | 'swap-locked'
  | 'duplicate-in-team'
  | 'timeout';

export type GenerationSuggestion =
  | 'enable-cross-team-duplicates'
  | 'reduce-bans'
  | 'reduce-locks'
  | 'choose-other-mode'
  | 'relax-quotas';

export class GenerationError extends Error {
  readonly code: GenerationErrorCode;
  readonly suggestions: GenerationSuggestion[];
  readonly details: Record<string, string | number>;

  constructor(
    code: GenerationErrorCode,
    message: string,
    options: {
      suggestions?: GenerationSuggestion[];
      details?: Record<string, string | number>;
    } = {},
  ) {
    super(message);
    this.name = 'GenerationError';
    this.code = code;
    this.suggestions = options.suggestions ?? [];
    this.details = options.details ?? {};
  }
}

export function isGenerationError(e: unknown): e is GenerationError {
  return e instanceof GenerationError;
}
