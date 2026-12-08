'use client';

import { useEffect, useSyncExternalStore } from 'react';
import s from './notifications.module.css';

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
    <div className={`${s.toast} ${n.tone === 'error' ? s.error : ''}`} role={n.tone === 'error' ? 'alert' : 'status'}>
      <span className={s.text}>{n.text}</span>
      {n.action && (
        <button type="button" className={s.action} onClick={() => { n.action!.run(); dismiss(n.id); }}>
          {n.action.label}
        </button>
      )}
      <button type="button" className={s.close} aria-label="Fechar aviso" onClick={() => dismiss(n.id)}>✕</button>
    </div>
  );
}

export function Notifications() {
  const list = useSyncExternalStore(subscribe, () => notices, () => notices);
  return (
    <div className={s.region} aria-live="polite">
      {list.map((n) => <Toast key={n.id} n={n} />)}
    </div>
  );
}
