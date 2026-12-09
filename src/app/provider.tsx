'use client';

import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Notifications } from '@/components/ui/notifications';
import { paths } from '@/config/paths';
import { theme } from '@/config/theme';
import { UNAUTHORIZED_EVENT } from '@/lib/api-client';
import { makeQueryClient } from '@/lib/react-query';

/** Provedores globais do cliente (bulletproof-react: app/provider): tema MUI e React Query. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient);
  const router = useRouter();

  // sessão expirada em qualquer chamada: limpa o cache e volta ao login
  useEffect(() => {
    const onUnauthorized = () => {
      client.clear();
      router.replace(paths.login);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [client, router]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={client}>
        {children}
        <Notifications />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
