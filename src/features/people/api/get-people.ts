import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Person, PersonBalance } from '../types';

/** Pessoas cadastradas (com "Eu" primeiro). */
export const peopleQuery = () => queryOptions({ queryKey: ['people', 'list'], queryFn: () => api.get<Person[]>('/people') });
export const usePeople = () => useQuery(peopleQuery());

/** Saldo de cada pessoa na fatura. */
export const balancesQuery = (fatura: string) =>
  queryOptions({
    queryKey: ['people', 'balances', fatura],
    queryFn: () => api.get<PersonBalance[]>('/balances', { fatura }),
    enabled: !!fatura,
  });
export const useBalances = (fatura: string) => useQuery(balancesQuery(fatura));
