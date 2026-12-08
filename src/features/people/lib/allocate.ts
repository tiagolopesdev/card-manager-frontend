import type { Allocation } from '../types';

/**
 * Distribui um valor pelas partes pendentes, da mais antiga para a mais
 * nova (FIFO). A última pode ficar parcial; o que sobrar vira crédito.
 */
export function allocateAmount(pending: Array<{ transactionId: string; leftCents: number }>, amountCents: number) {
  let left = Math.max(0, amountCents);
  const allocations: Allocation[] = [];
  for (const p of pending) {
    if (left <= 0) break;
    const cents = Math.min(p.leftCents, left);
    if (cents > 0) allocations.push({ transactionId: p.transactionId, cents });
    left -= cents;
  }
  return { allocations, creditCents: left };
}

/** Quita exatamente as partes escolhidas (o valor é o que falta em cada uma). */
export function allocateSelected(pending: Array<{ transactionId: string; leftCents: number }>, ids: string[]) {
  const wanted = new Set(ids);
  const allocations = pending.filter((p) => wanted.has(p.transactionId)).map((p) => ({ transactionId: p.transactionId, cents: p.leftCents }));
  return { allocations, amountCents: allocations.reduce((a, x) => a + x.cents, 0) };
}

export const statusOf = (shareCents: number, paidCents: number) =>
  paidCents >= shareCents ? ('paid' as const) : paidCents > 0 ? ('partial' as const) : ('pending' as const);
