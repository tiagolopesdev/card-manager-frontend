import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Rule, RuleSuggestion } from '../types';

export const rulesQuery = () => queryOptions({ queryKey: ['rules', 'list'], queryFn: () => api.get<Rule[]>('/rules') });
export const useRules = () => useQuery(rulesQuery());

export const suggestionsQuery = (fatura: string) =>
  queryOptions({
    queryKey: ['rules', 'suggestions', fatura],
    queryFn: () => api.get<RuleSuggestion[]>('/rules/suggestions', { fatura }),
    enabled: !!fatura,
  });
export const useRuleSuggestions = (fatura: string) => useQuery(suggestionsQuery(fatura));

export function useCreateRule(opts: { onSuccess?: (r: Rule) => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { match: string; person: string; half: boolean }) => api.post<Rule>('/rules', body),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['rules'] });
      opts.onSuccess?.(r);
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}

export function useDeleteRule(opts: { onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/rules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
    onError: (e) => opts.onError?.(e as Error),
  });
}

/** Aplica as regras às compras pendentes que estão como "Eu" (opcionalmente só uma regra ou fatura). */
export function useApplyRules(opts: { onSuccess?: (updated: number) => void; onError?: (e: Error) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { fatura?: string; ruleId?: string } = {}) => api.post<{ updated: number }>('/rules/apply', body),
    onSuccess: (r) => {
      qc.invalidateQueries();
      opts.onSuccess?.(r.updated);
    },
    onError: (e) => opts.onError?.(e as Error),
  });
}
