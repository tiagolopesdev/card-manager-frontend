import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function useSetSaved(opts: { onSuccess?: (updated: number) => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, saved }: { ids: string[]; saved: boolean }) =>
      api.post<{ updated: number }>('/transactions/mark-saved', { ids, saved }),
    onSuccess: (r) => {
      qc.invalidateQueries();
      opts.onSuccess?.(r.updated);
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}
