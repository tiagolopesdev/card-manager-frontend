'use client';

import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import PeopleAltOutlined from '@mui/icons-material/PeopleAltOutlined';
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { paths } from '@/config/paths';

const Logo = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
    <rect x="2" y="7" width="26" height="17" rx="4" fill="#00A86B" />
    <rect x="2" y="11" width="26" height="4" fill="#10241B" />
  </svg>
);

const Brand = () => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, fontWeight: 800, fontSize: 18, letterSpacing: '-0.01em' }}>
    <Logo />
    Meu cartão
  </Box>
);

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
    { key: 'fatura', label: 'Fatura', href: paths.fatura(fatura), active: pathname === '/', icon: <ReceiptLongOutlined /> },
    {
      key: 'pessoas',
      label: 'Pessoas',
      href: fatura ? `${paths.pessoas()}?fatura=${fatura}` : paths.pessoas(),
      active: pathname.startsWith('/pessoas'),
      icon: <PeopleAltOutlined />,
    },
    { key: 'historico', label: 'Histórico', href: paths.historico, active: pathname.startsWith('/historico'), icon: <BarChartOutlined /> },
  ];
  const current = items.find((i) => i.active)?.key ?? false;

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex' }}>
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flex: '0 0 248px', position: 'sticky', top: 0, height: '100dvh', flexDirection: 'column', gap: 3.5,
          px: 2.5, py: 3.5, bgcolor: 'brand.nav', color: '#E8F1EC',
        }}
      >
        <Box sx={{ px: 1 }}><Brand /></Box>
        <List component="nav" aria-label="Principal" disablePadding sx={{ display: 'grid', gap: 0.5 }}>
          {items.map((i) => (
            <ListItemButton
              key={i.key}
              component={Link}
              href={i.href}
              aria-current={i.active ? 'page' : undefined}
              selected={i.active}
              sx={{
                minHeight: 44, borderRadius: '10px', px: 1.5, color: 'brand.navText',
                '&:hover': { color: '#fff', bgcolor: 'transparent' },
                '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'brand.navActive', color: '#fff' },
              }}
            >
              <ListItemIcon sx={{ color: 'inherit', minWidth: 34 }}>{i.icon}</ListItemIcon>
              <ListItemText primary={i.label} slotProps={{ primary: { sx: { fontWeight: i.active ? 600 : 400 } } }} />
            </ListItemButton>
          ))}
        </List>
        <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {sideActions}
          {sideFooter}
          {onLogout && (
            <Button size="small" onClick={onLogout} sx={{ alignSelf: 'start', color: 'brand.navText', px: 1, '&:hover': { color: '#fff' } }}>
              Sair
            </Button>
          )}
        </Box>
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: '0 0 calc(96px + env(safe-area-inset-bottom))', md: '32px clamp(20px, 4vw, 56px) 64px' } }}>
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' }, justifyContent: 'space-between', alignItems: 'center', gap: 1.5,
            px: 2, pb: 1, pt: 'calc(12px + env(safe-area-inset-top))', bgcolor: 'brand.surface',
          }}
        >
          <Brand />
          {mobileActions}
        </Box>
        <Box sx={{ maxWidth: 1120, mx: 'auto', display: 'flex', flexDirection: 'column', gap: { xs: 0, md: 3.5 } }}>{children}</Box>
      </Box>

      <Paper
        square
        elevation={0}
        sx={{
          display: { xs: 'block', md: 'none' }, position: 'fixed', zIndex: 1100, left: 0, right: 0, bottom: 0,
          borderTop: 1, borderColor: 'divider', pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <BottomNavigation component="nav" aria-label="Principal" showLabels value={current} sx={{ height: 64 }}>
          {items.map((i) => (
            <BottomNavigationAction
              key={i.key}
              value={i.key}
              label={i.label}
              icon={i.icon}
              component={Link}
              href={i.href}
              aria-current={i.active ? 'page' : undefined}
              sx={{ color: 'text.secondary', '&.Mui-selected': { color: 'primary.main', fontWeight: 600 } }}
            />
          ))}
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
