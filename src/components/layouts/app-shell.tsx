'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { paths } from '@/config/paths';
import s from './app-shell.module.css';

const Logo = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
    <rect x="2" y="7" width="26" height="17" rx="4" fill="#00A86B" />
    <rect x="2" y="11" width="26" height="4" fill="#10241B" />
  </svg>
);

const icons = {
  fatura: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3 10h18" stroke="currentColor" strokeWidth="2" /></svg>,
  pessoas: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M16 6.5a3 3 0 0 1 0 5.5M18 14.8c1.4.6 2.4 2 2.8 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  historico: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V12M10 19V7M15 19v-5M20 19V5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>,
};

/**
 * Moldura do app: barra lateral no computador, barra inferior no celular.
 * As ações (importar) entram por props: o layout não conhece features.
 */
export function AppShell({
  children,
  sideActions,
  mobileActions,
  sideFooter,
  onLogout,
}: {
  children: ReactNode;
  sideActions?: ReactNode;
  mobileActions?: ReactNode;
  sideFooter?: ReactNode;
  onLogout?: () => void;
}) {
  const pathname = usePathname();
  const fatura = useSearchParams().get('fatura') ?? undefined;
  const items = [
    { key: 'fatura' as const, label: 'Fatura', href: paths.fatura(fatura), active: pathname === '/' },
    { key: 'pessoas' as const, label: 'Pessoas', href: fatura ? `${paths.pessoas()}?fatura=${fatura}` : paths.pessoas(), active: pathname.startsWith('/pessoas') },
    { key: 'historico' as const, label: 'Histórico', href: paths.historico, active: pathname.startsWith('/historico') },
  ];

  return (
    <div className={s.shell}>
      <aside className={s.side}>
        <div className={s.brand}><Logo />Meu cartão</div>
        <nav aria-label="Principal" className={s.nav}>
          {items.map((i) => (
            <Link key={i.key} href={i.href} className={s.link} aria-current={i.active ? 'page' : undefined}>
              {icons[i.key]}{i.label}
            </Link>
          ))}
        </nav>
        <div className={s.sideFoot}>
          {sideActions}
          {sideFooter}
          {onLogout && <button type="button" className={s.logout} onClick={onLogout}>Sair</button>}
        </div>
      </aside>

      <main className={s.main}>
        <div className={s.mobileTop}>
          <span className={s.brand} style={{ padding: 0 }}><Logo />Meu cartão</span>
          {mobileActions}
        </div>
        <div className={s.inner}>{children}</div>
      </main>

      <nav aria-label="Principal" className={s.bottom}>
        {items.map((i) => (
          <Link key={i.key} href={i.href} className={s.tab} aria-current={i.active ? 'page' : undefined}>
            {icons[i.key]}{i.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
