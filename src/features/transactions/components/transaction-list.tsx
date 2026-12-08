'use client';

import type { ReactNode } from 'react';
import { brl, longDay } from '@/utils/format';
import type { Transaction, TransactionPatch } from '../types';
import { TransactionRow } from './transaction-row';
import s from './transaction-list.module.css';

/**
 * Compras agrupadas por dia. O campo "de quem" chega pronto em
 * renderPerson: esta feature não conhece a feature de pessoas.
 */
export function TransactionList({
  items,
  colors,
  renderPerson,
  onPatch,
  onToggleSaved,
  onDelete,
}: {
  items: Transaction[];
  colors: Record<string, string>;
  renderPerson: (t: Transaction) => ReactNode;
  onPatch: (t: Transaction, p: TransactionPatch) => void;
  onToggleSaved: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
}) {
  const days = new Map<string, Transaction[]>();
  for (const t of items) days.set(t.date, [...(days.get(t.date) ?? []), t]);

  return (
    <div className={s.list}>
      {[...days.entries()].map(([date, rows]) => (
        <section key={date} className={s.day} aria-label={longDay(date)}>
          <div className={s.dayHead}>
            <h2>{longDay(date)}</h2>
            <span>{brl(rows.filter((r) => r.amountCents > 0).reduce((a, r) => a + r.amountCents, 0))}</span>
          </div>
          {rows.map((t) => (
            <TransactionRow
              key={t.id}
              t={t}
              colors={colors}
              personSlot={renderPerson(t)}
              onPatch={(p) => onPatch(t, p)}
              onToggleSaved={() => onToggleSaved(t)}
              onDelete={() => onDelete(t)}
            />
          ))}
        </section>
      ))}
      <p className={`${s.hint} ${s.touchOnly}`}>Deslize uma compra para a esquerda para guardar.</p>
    </div>
  );
}
