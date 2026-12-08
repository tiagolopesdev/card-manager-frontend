import { ME } from '@/config/constants';
import type { FaturaSummary, PersonShare, Share } from '../types';
import { isSettled } from './shares';

export interface SummaryInput {
  amountCents: number;
  shares: Share[];
  saved?: boolean | null;
}

/** Quanto de cada pessoa nesta compra: [pessoa, centavos][] (usado no histórico). */
export const splitShares = (t: { shares: Array<{ person: string; cents: number }> }): Array<[string, number]> =>
  t.shares.filter((s) => s.cents > 0).map((s) => [s.person, s.cents]);

export function summarize(items: SummaryInput[], people: string[]): FaturaSummary {
  const buys = items.filter((t) => t.amountCents > 0);
  const per = new Map<string, PersonShare>();
  const row = (p: string) => {
    if (!per.has(p)) per.set(p, { person: p, totalCents: 0, savedCents: 0, pendingCents: 0 });
    return per.get(p)!;
  };
  for (const p of people) row(p);

  let totalCents = 0;
  let savedCents = 0;
  let savedCount = 0;
  for (const t of buys) {
    totalCents += t.amountCents;
    for (const s of t.shares) {
      if (s.cents <= 0) continue;
      const done = s.person === ME ? (t.saved ? s.cents : 0) : Math.min(s.paidCents, s.cents);
      const r = row(s.person);
      r.totalCents += s.cents;
      r.savedCents += done;
      r.pendingCents += s.cents - done;
      savedCents += done;
    }
    if (isSettled(t.amountCents, t.shares, !!t.saved)) savedCount++;
  }
  return {
    totalCents,
    savedCents,
    pendingCents: totalCents - savedCents,
    count: buys.length,
    savedCount,
    pendingCount: buys.length - savedCount,
    byPerson: [...per.values()],
  };
}
