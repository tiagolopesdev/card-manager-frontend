import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { paths } from '@/config/paths';
import { isAuthenticated } from '@/features/auth/server/session';
import { AppFrame } from './_components/app-frame';

// as telas dependem do cookie de sessão: sempre renderizadas no servidor
export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) redirect(paths.login);
  return (
    <Suspense>
      <AppFrame>{children}</AppFrame>
    </Suspense>
  );
}
