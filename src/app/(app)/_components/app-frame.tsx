'use client';

import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layouts/app-shell';
import { notify, notifyError } from '@/components/ui/notifications';
import { paths } from '@/config/paths';
import { useLogout } from '@/features/auth/api/session';
import { useFaturaInfo } from '@/features/imports/api/import-csv';
import { ImportButton } from '@/features/imports/components/import-button';
import type { ImportResult } from '@/features/imports/types';
import { dayMonth, faturaMonth, plural } from '@/utils/format';
import { useSelectedFatura } from './use-selected-fatura';

function LastImport({ fatura }: { fatura: string }) {
  const { data } = useFaturaInfo(fatura);
  const li = data?.lastImport;
  if (!li) return null;
  const at = new Date(li.at).toLocaleDateString('sv-SE');
  return (
    <Typography sx={{ fontSize: 13, lineHeight: 1.45, color: '#9DB5A8', px: 0.5 }}>
      Última importação em {dayMonth(at)}: {plural(li.added, 'nova', 'novas')}, {li.duplicates} já existia{li.duplicates === 1 ? '' : 'm'}.
    </Typography>
  );
}

/** Moldura com importação, navegação e saída, montada a partir das features. */
export function AppFrame({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { fatura } = useSelectedFatura();
  const logout = useLogout({ onSuccess: () => router.replace(paths.login) });

  const onImported = (r: ImportResult, file: File) => {
    const parts = [plural(r.added, 'nova', 'novas'), `${r.duplicates} já existia${r.duplicates === 1 ? '' : 'm'}`];
    if (r.autoClassified) parts.push(`${plural(r.autoClassified, 'classificada', 'classificadas')} por regra`);
    notify(`${file.name}, fatura de ${faturaMonth(r.fatura)}: ${parts.join(', ')}.`);
    router.push(paths.fatura(r.fatura));
  };
  const onError = (e: Error, file: File) => notifyError(new Error(`${file.name}: ${e.message}`));

  return (
    <AppShell
      sideActions={<ImportButton dropZone onImported={onImported} onError={onError} />}
      mobileActions={<ImportButton variant="icon" onImported={onImported} onError={onError} />}
      sideFooter={fatura ? <LastImport fatura={fatura} /> : null}
      onLogout={() => logout.mutate()}
    >
      {children}
    </AppShell>
  );
}
