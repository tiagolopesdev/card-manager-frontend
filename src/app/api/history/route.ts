import { z } from 'zod';
import { computeHistory } from '@/features/history/lib/compute';
import { listPeople } from '@/features/people/server/people.service';
import { guardedCents } from '@/features/transactions/lib/shares';
import { splitShares } from '@/features/transactions/lib/summary';
import { listFaturas, listForFaturas } from '@/features/transactions/server/transactions.service';
import { handler, query } from '../_lib/handler';

/** Histórico das últimas N faturas (6 ou 12). */
export const GET = handler(async (req) => {
  const months = z.coerce.number().int().min(2).max(24).default(6).parse(query(req).months ?? undefined);
  const faturas = (await listFaturas()).slice(0, months).map((f) => f.fatura).reverse();
  const [items, people] = await Promise.all([listForFaturas(faturas), listPeople()]);
  const withGuarded = items.map((t) => ({ ...t, guardedCents: guardedCents(t.shares, t.saved) }));
  return computeHistory(faturas, withGuarded, people, splitShares);
});
