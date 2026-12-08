import 'server-only';
import { allocateAmount, allocateSelected } from '@/features/people/lib/allocate';
import { createPayment, deletePayment } from '@/features/people/server/people.service';
import { applyAllocations, pendingSharesFor } from '@/features/transactions/server/transactions.service';
import { HttpError } from '@/lib/errors';

/**
 * Registra um pagamento recebido. O dinheiro vai para a caixinha e quita
 * as partes escolhidas (transactionIds) ou um valor livre, das partes
 * mais antigas para as mais novas.
 */
export async function registerPayment(
  person: string,
  body: { fatura: string; transactionIds?: string[]; amountCents?: number; date?: string; note?: string },
) {
  const pending = await pendingSharesFor(person, body.fatura);
  let allocations;
  let amountCents: number;
  let creditCents = 0;
  if (body.transactionIds) {
    const sel = allocateSelected(pending, body.transactionIds);
    if (sel.allocations.length !== new Set(body.transactionIds).size) {
      throw new HttpError(409, 'Alguma das partes escolhidas já foi paga. Atualize a tela e tente de novo.');
    }
    ({ allocations, amountCents } = sel);
  } else {
    amountCents = body.amountCents!;
    ({ allocations, creditCents } = allocateAmount(pending, amountCents));
  }

  const payment = await createPayment({ person, fatura: body.fatura, amountCents, allocations, creditCents, date: body.date, note: body.note });
  try {
    await applyAllocations(person, allocations);
  } catch (e) {
    await deletePayment(payment.id).catch(() => {});
    throw e;
  }
  return payment;
}

/** Apaga o pagamento; as partes que ele quitou voltam a ficar a receber. */
export async function removePayment(id: string) {
  const p = await deletePayment(id);
  await applyAllocations(p.person, p.allocations, -1);
}
