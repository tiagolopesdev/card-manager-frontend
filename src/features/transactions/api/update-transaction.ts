import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Transaction, TransactionPatch } from '../types';

/**
 * Atualiza uma movimentação com resposta otimista: a tela muda na hora e
 * volta atrás se o servidor recusar. A linha continua visível até a
 * próxima atualização da lista, para dar tempo de desfazer.
 */
export function useUpdateTransaction(opts: { onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TransactionPatch }) => api.patch<Transaction>(`/transactions/${id}`, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: ['transactions'] });
      const previous = qc.getQueriesData<Transaction[]>({ queryKey: ['transactions'] });
      qc.setQueriesData<Transaction[]>({ queryKey: ['transactions'] }, (old) =>
        old?.map((t) => {
          if (t.id !== id) return t;
          const { shares, ...rest } = patch;
          const next: Transaction = { ...t, ...rest };
          if (shares) {
            // preserva o que cada pessoa já pagou, como o servidor faz
            next.shares = shares.filter((s) => s.cents > 0).map((s) => ({
              ...s,
              paidCents: s.person === 'Eu' ? 0 : (t.shares.find((o) => o.person === s.person)?.paidCents ?? 0),
            }));
          }
          return next;
        }),
      );
      return { previous };
    },
    onError: (e, _v, ctx) => {
      ctx?.previous.forEach(([key, data]) => qc.setQueryData(key, data));
      opts.onError?.(e as Error);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['summary'] });
      qc.invalidateQueries({ queryKey: ['people'] });
    },
  });
}
