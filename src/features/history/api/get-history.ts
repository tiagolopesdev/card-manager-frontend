import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { History } from '../types';

export const historyQuery = (months: number) =>
  queryOptions({ queryKey: ['history', months], queryFn: () => api.get<History>('/history', { months }) });
export const useHistory = (months: number) => useQuery(historyQuery(months));
