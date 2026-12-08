import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { FaturaInfo, ImportResult } from '../types';

export function useImportCsv(opts: { onSuccess?: (r: ImportResult, file: File) => void; onError?: (e: Error, file: File) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api.post<ImportResult>('/import', form);
    },
    onSuccess: (r, file) => {
      qc.invalidateQueries();
      opts.onSuccess?.(r, file);
    },
    onError: (e, file) => opts.onError?.(e as Error, file),
  });
}

export const faturaInfoQuery = (fatura: string) =>
  queryOptions({
    queryKey: ['fatura-info', fatura],
    queryFn: () => api.get<FaturaInfo>(`/faturas/${fatura}`),
    enabled: !!fatura,
  });
export const useFaturaInfo = (fatura: string) => useQuery(faturaInfoQuery(fatura));
