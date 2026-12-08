import { queryOptions, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { PersonStatement } from '../types';

export const statementQuery = (person: string, fatura: string) =>
  queryOptions({
    queryKey: ['people', 'statement', person, fatura],
    queryFn: () => api.get<PersonStatement>(`/people/${encodeURIComponent(person)}/statement`, { fatura }),
    enabled: !!person && !!fatura && person !== 'Eu',
  });
export const useStatement = (person: string, fatura: string) => useQuery(statementQuery(person, fatura));
