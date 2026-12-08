import { listFaturaInfo } from '@/features/imports/server/imports.service';
import { listFaturas } from '@/features/transactions/server/transactions.service';
import { handler } from '../_lib/handler';

/** Faturas com movimentações, da mais recente para a mais antiga, com vencimento. */
export const GET = handler(async () => {
  const [list, info] = await Promise.all([listFaturas(), listFaturaInfo()]);
  const due = new Map(info.map((i) => [i.fatura, i.dueDate]));
  return list.map((f) => ({ ...f, dueDate: due.get(f.fatura) ?? null }));
});
