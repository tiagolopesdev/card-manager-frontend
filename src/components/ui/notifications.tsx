'use client';

import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import { useEffect, useSyncExternalStore } from 'react';

export interface Notice {
  id: number;
  text: string;
  tone: 'info' | 'error';
  action?: { label: string; run: () => void };
}

// store mínimo (sem dependência): avisos curtos que somem sozinhos
let notices: Notice[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let seq = 0;

export function notify(text: string, opts: { tone?: Notice['tone']; action?: Notice['action'] } = {}) {
  const n: Notice = { id: ++seq, text, tone: opts.tone ?? 'info', action: opts.action };
  notices = [...notices.slice(-1), n]; // no máximo dois avisos na tela
  emit();
  return n.id;
}
export const notifyError = (e: unknown) => notify((e as Error)?.message ?? 'Algo deu errado.', { tone: 'error' });
export function dismiss(id: number) {
  notices = notices.filter((n) => n.id !== id);
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function Toast({ n }: { n: Notice }) {
  useEffect(() => {
    const t = setTimeout(() => dismiss(n.id), n.action ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <Paper
      role={n.tone === 'error' ? 'alert' : 'status'}
      elevation={8}
      sx={{
        display: 'flex', alignItems: 'center', gap: 1.5, py: 1.5, pl: 2, pr: 1, borderRadius: '12px', fontSize: 15,
        bgcolor: n.tone === 'error' ? '#7A1A33' : 'primary.main', color: '#fff',
        '@keyframes cmToastIn': { from: { transform: 'translateY(8px)', opacity: 0 } },
        animation: 'cmToastIn .18s ease-out',
      }}
    >
      <Box component="span" sx={{ flex: 1 }}>{n.text}</Box>
      {n.action && (
        <Button
          size="small"
          sx={{ color: '#7FE0B7', fontWeight: 700, minHeight: 36, '&:hover': { color: '#fff' } }}
          onClick={() => {
            n.action!.run();
            dismiss(n.id);
          }}
        >
          {n.action.label}
        </Button>
      )}
      <IconButton size="small" aria-label="Fechar aviso" sx={{ color: 'brand.navText' }} onClick={() => dismiss(n.id)}>
        <CloseIcon fontSize="small" />
      </IconButton>
    </Paper>
  );
}

export function Notifications() {
  const list = useSyncExternalStore(subscribe, () => notices, () => notices);
  return (
    <Box
      aria-live="polite"
      sx={{
        position: 'fixed', zIndex: 1400, left: '50%', transform: 'translateX(-50%)', display: 'grid', gap: 1,
        width: 'min(520px, calc(100vw - 32px))',
        bottom: { xs: 'calc(92px + env(safe-area-inset-bottom))', md: 24 },
      }}
    >
      {list.map((n) => <Toast key={n.id} n={n} />)}
    </Box>
  );
}
