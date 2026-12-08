import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Person } from '../types';

export function useAddPerson(opts: { onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post<Person>('/people', { name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
    onError: (e) => opts.onError?.(e as Error),
  });
}
