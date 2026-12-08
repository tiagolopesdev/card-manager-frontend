import { listPeopleNames, paymentInput } from '@/features/people/server/people.service';
import { HttpError } from '@/lib/errors';
import { handler, json } from '../../../_lib/handler';
import { registerPayment } from '../../../_lib/payments';

type Ctx = { params: Promise<{ name: string }> };

/** { fatura, transactionIds } (partes escolhidas) ou { fatura, amountCents } (valor livre). */
export const POST = handler<Ctx>(async (req, { params }) => {
  const person = decodeURIComponent((await params).name);
  if (!(await listPeopleNames()).includes(person)) throw new HttpError(404, 'Pessoa não encontrada.');
  return registerPayment(person, paymentInput.parse(await json(req)));
});
