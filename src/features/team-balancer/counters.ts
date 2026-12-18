/**
 * Kit-mechanics counters between Pokémon (src/data/counters.json, built by
 * `npm run build:counters` from the draft simulator's kit rules). Used by the balancer's
 * «Enfrentamientos» criterion and by the generator's brake on extreme matchups.
 *
 * These describe mechanics (reliable lockdown vs mobile picks, anti-heal vs healing, dive vs
 * immobile carries…), not results: they cannot be validated against match outcomes with public
 * data, so they only shape how even two lineups look, never a win prediction.
 */
export interface CounterTableData {
  ids: string[];
  scale: number;
  /** base64 of an n×n byte matrix: byte[i * n + j] / scale = how much ids[i] counters ids[j]. */
  value: string;
}

function decodeBase64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function isCounterTableData(x: unknown): x is CounterTableData {
  const d = x as CounterTableData | null;
  return (
    !!d &&
    Array.isArray(d.ids) &&
    typeof d.scale === 'number' &&
    typeof d.value === 'string' &&
    d.value.length > 0
  );
}

/** What one Pokémon faces from a lineup: how many of them counter it, and how hard in total. */
export interface Received {
  count: number;
  value: number;
}

export class CounterTable {
  private readonly index: Map<string, number>;
  private readonly bytes: Uint8Array;
  private readonly n: number;
  private readonly scale: number;

  constructor(data: CounterTableData) {
    this.n = data.ids.length;
    this.index = new Map(data.ids.map((id, i) => [id, i]));
    this.bytes = decodeBase64(data.value);
    this.scale = data.scale;
    if (this.bytes.length !== this.n * this.n) throw new Error('counters.json: bad matrix size');
  }

  /** How much `attacker` counters `target` by kit mechanics (0 = no rule applies; unknown ids 0). */
  value(attacker: string, target: string): number {
    const i = this.index.get(attacker);
    const j = this.index.get(target);
    if (i === undefined || j === undefined) return 0;
    return this.bytes[i * this.n + j]! / this.scale;
  }

  /** What `target` faces from a lineup of `attackers`. */
  received(target: string, attackers: readonly string[]): Received {
    let count = 0;
    let value = 0;
    for (const a of attackers) {
      const v = this.value(a, target);
      if (v > 0) {
        count++;
        value += v;
      }
    }
    return { count, value };
  }

  /** Total counter pressure a lineup takes from the other one (sum over every pair). */
  pressure(targets: readonly string[], attackers: readonly string[]): number {
    let total = 0;
    for (const t of targets) total += this.received(t, attackers).value;
    return total;
  }

  /** True when every id of both lineups is in the table (otherwise the criterion is dropped). */
  covers(ids: readonly string[]): boolean {
    return ids.every((id) => this.index.has(id));
  }
}
