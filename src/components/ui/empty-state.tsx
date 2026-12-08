import type { ReactNode } from 'react';

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--muted)', display: 'grid', gap: 8, justifyItems: 'center' }}>
      <b style={{ color: 'var(--ink)', fontSize: 20 }}>{title}</b>
      {children && <p style={{ maxWidth: 420 }}>{children}</p>}
      {action}
    </div>
  );
}
