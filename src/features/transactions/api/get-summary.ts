import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { FaturaSummary } from '../types';

export const summaryQuery = (fatura: string) =>
  queryOptions({
    queryKey: ['summary', fatura],
    queryFn: () => api.get<FaturaSummary>('/summary', { fatura }),
    enabled: !!fatura,
  });

export const useFaturaSummary = (fatura: string) => useQuery(summaryQuery(fatura));
