import { QueryClient, type DefaultOptions } from '@tanstack/react-query';

export const queryConfig = {
  queries: {
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => (error as { status?: number }).status !== 401 && count < 2,
  },
} satisfies DefaultOptions;

export const makeQueryClient = () => new QueryClient({ defaultOptions: queryConfig });
