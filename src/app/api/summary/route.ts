import { listPeopleNames } from '@/features/people/server/people.service';
import { getSummary } from '@/features/transactions/server/transactions.service';
import { faturaParam, handler, query } from '../_lib/handler';

/** Caixinha da fatura: total, guardado, pendente e divisão por pessoa. */
export const GET = handler(async (req) => {
  const fatura = faturaParam.parse(query(req).fatura);
  return getSummary(fatura, await listPeopleNames());
});
