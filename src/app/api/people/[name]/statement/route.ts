import { ME } from '@/config/constants';
import { statusOf } from '@/features/people/lib/allocate';
import { listPayments, listPeople } from '@/features/people/server/people.service';
import type { PersonStatement } from '@/features/people/types';
import { listForPerson } from '@/features/transactions/server/transactions.service';
import { HttpError } from '@/lib/errors';
import { faturaParam, handler, query } from '../../../_lib/handler';

type Ctx = { params: Promise<{ name: string }> };

/** Extrato da pessoa na fatura: a parte dela em cada compra, o que já pagou e os pagamentos. */
export const GET = handler<Ctx>(async (req, { params }): Promise<PersonStatement> => {
  const name = decodeURIComponent((await params).name);
  const fatura = faturaParam.parse(query(req).fatura);
  const person = (await listPeople()).find((p) => p.name === name);
  if (!person || name === ME) throw new HttpError(404, 'Pessoa não encontrada.');

  const [buys, payments] = await Promise.all([listForPerson(name, fatura), listPayments({ person: name, fatura })]);
  const items = buys.map((t) => {
    const s = t.shares.find((x) => x.person === name)!;
    const paid = Math.min(s.paidCents, s.cents);
    return {
      transactionId: t.id,
      date: t.date,
      title: t.title,
      amountCents: t.amountCents,
      shareCents: s.cents,
      paidCents: paid,
      split: t.shares.filter((x) => x.cents > 0).length > 1,
      status: statusOf(s.cents, paid),
    };
  });
  const totalCents = items.reduce((a, i) => a + i.shareCents, 0);
  const paidCents = items.reduce((a, i) => a + i.paidCents, 0);
  return {
    person,
    fatura,
    totalCents,
    paidCents,
    owedCents: totalCents - paidCents,
    creditCents: payments.reduce((a, p) => a + p.creditCents, 0),
    items,
    payments,
  };
});
