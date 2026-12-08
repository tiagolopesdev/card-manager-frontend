import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Transaction, TransactionFilters } from '../types';

export const transactionsQuery = (f: TransactionFilters) =>
  queryOptions({
    queryKey: ['transactions', f],
    queryFn: () => api.get<Transaction[]>('/transactions', { ...f }),
    enabled: !!f.fatura,
    placeholderData: keepPreviousData,
  });

export const useTransactions = (f: TransactionFilters) => useQuery(transactionsQuery(f));
