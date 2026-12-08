import { listPeople } from '@/features/people/server/people.service';
import type { PersonBalance } from '@/features/people/types';
import { getSummary } from '@/features/transactions/server/transactions.service';
import { faturaParam, handler, query } from '../_lib/handler';

/**
 * Saldo de cada pessoa na fatura: a parte dela, o que já está na caixinha
 * (guardado por você ou pago por ela) e o que falta.
 */
export const GET = handler(async (req): Promise<PersonBalance[]> => {
  const fatura = faturaParam.parse(query(req).fatura);
  const people = await listPeople();
  const summary = await getSummary(fatura, people.map((p) => p.name));
  return people.map((p) => {
    const s = summary.byPerson.find((x) => x.person === p.name);
    return { ...p, totalCents: s?.totalCents ?? 0, paidCents: s?.savedCents ?? 0, owedCents: s?.pendingCents ?? 0 };
  });
});
