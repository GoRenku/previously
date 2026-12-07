/**
 * How a show names its positions: seasons and episodes for a series, film titles for a film
 * series. A film series stores each film as a season holding one episode (S1E1, S2E1, …), so
 * the gate is the same for both; only the words change.
 */
import type { EpCode } from './schema.ts';

export interface UnitMeta {
  format?: 'series' | 'films';
  seasons: { number: number; title?: string }[];
}

export interface Units {
  films: boolean;
  /** A position as a reader says it: "S2·E1", or "Dune: Part Two". */
  code: (code: EpCode) => string;
  /** A season as a reader says it: "Season 2", or "Dune: Part Two". */
  season: (n: number) => string;
  /** The same, short, for chips and buttons: "Season 2", or "Part Two". */
  short: (n: number) => string;
  /** "episode" or "film" (and the plurals), for running text. */
  one: string;
  many: string;
}

const CODE = /^S(\d+)E(\d+)$/i;

export function units(meta?: UnitMeta | null): Units {
  if (meta?.format !== 'films') {
    return {
      films: false, one: 'episode', many: 'episodes',
      season: (n) => `Season ${n}`,
      short: (n) => `Season ${n}`,
      code: (code) => {
        const m = CODE.exec(code);
        return m ? (m[1] === '0' ? 'the premiere' : `S${m[1]}·E${m[2]}`) : code;
      },
    };
  }
  const titles = new Map(meta.seasons.map((s) => [s.number, s.title ?? `Film ${s.number}`]));
  const season = (n: number) => titles.get(n) ?? `Film ${n}`;
  return {
    films: true, one: 'film', many: 'films', season,
    short: (n) => season(n).split(': ').pop()!,
    code: (code) => {
      const m = CODE.exec(code);
      return m ? (m[1] === '0' ? 'the premise' : season(Number(m[1]))) : code;
    },
  };
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 };

/** "Part Two", "part 2", "film 2", "movie two" → 2 (a film series' position, said in words). */
export function filmNumber(input: string): number | null {
  const m = /(?:^|\b)(?:part|film|movie)\s*([0-9]+|[a-z]+)\s*$/i.exec(input.trim());
  if (!m) return null;
  const w = m[1].toLowerCase();
  const n = /^\d+$/.test(w) ? Number(w) : WORDS[w];
  return n ? n : null;
}
