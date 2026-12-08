import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Payment } from '../types';

export type NewPayment =
  | { person: string; fatura: string; transactionIds: string[]; date?: string; note?: string }
  | { person: string; fatura: string; amountCents: number; date?: string; note?: string };

/** Registra um pagamento: quita as partes escolhidas (ou um valor livre) e o valor entra na caixinha. */
export function useAddPayment(opts: { onSuccess?: (p: Payment) => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ person, ...body }: NewPayment) => api.post<Payment>(`/people/${encodeURIComponent(person)}/payments`, body),
    onSuccess: (p) => {
      qc.invalidateQueries(); // caixinha, compras e saldos mudam juntos
      opts.onSuccess?.(p);
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}

/** Apaga o pagamento; as partes que ele quitou voltam a ficar a receber. */
export function useDeletePayment(opts: { onSuccess?: () => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/payments/${id}`),
    onSuccess: () => {
      qc.invalidateQueries();
      opts.onSuccess?.();
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}
