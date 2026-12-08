import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export interface FaturaItem {
  fatura: string;
  count: number;
  totalCents: number;
}

export const faturasQuery = () => queryOptions({ queryKey: ['faturas'], queryFn: () => api.get<FaturaItem[]>('/faturas') });
export const useFaturas = () => useQuery(faturasQuery());
