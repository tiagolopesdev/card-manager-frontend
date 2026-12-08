import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function useRemovePerson(opts: { onSuccess?: () => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.delete(`/people/${encodeURIComponent(name)}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['people'] });
      qc.invalidateQueries({ queryKey: ['rules'] });
      opts.onSuccess?.();
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}
