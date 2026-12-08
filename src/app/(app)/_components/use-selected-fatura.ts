'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { useFaturas } from '@/features/transactions/api/get-faturas';

/** Fatura escolhida (?fatura=AAAA-MM na URL); sem ela, a mais recente. */
export function useSelectedFatura() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const faturas = useFaturas();
  const list = faturas.data ?? [];
  const fromUrl = params.get('fatura');
  const fatura = fromUrl && list.some((f) => f.fatura === fromUrl) ? fromUrl : (list[0]?.fatura ?? '');

  const setFatura = useCallback(
    (f: string) => {
      const next = new URLSearchParams(params);
      next.set('fatura', f);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  return { fatura, setFatura, faturas: list, isLoading: faturas.isLoading, error: faturas.error };
}
