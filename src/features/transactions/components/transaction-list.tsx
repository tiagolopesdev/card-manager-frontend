'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { brl, longDay } from '@/utils/format';
import type { Transaction, TransactionPatch } from '../types';
import { TransactionRow } from './transaction-row';

const managerTransactionsByDay = (items: Transaction[]) => {
  const days = new Map<string, Transaction[]>();
  for (const t of items) days.set(t.date, [...(days.get(t.date) ?? []), t]);
  return days;
}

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
  selecting = false,
  selected,
  onSelect,
  onLongPress,
}: {
  items: Transaction[];
  colors: Record<string, string>;
  renderPerson: (t: Transaction) => ReactNode;
  onPatch: (t: Transaction, p: TransactionPatch) => void;
  onToggleSaved: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
  selecting?: boolean;
  selected?: ReadonlySet<string>;
  onSelect?: (t: Transaction) => void;
  onLongPress?: (t: Transaction) => void;
}) {

  const days = managerTransactionsByDay(items);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 0.5, md: 2.75 } }}>
      {[...days.entries()].map(([date, rows]) => (
        <Box component="section" key={date} aria-label={longDay(date)} sx={{ display: 'flex', flexDirection: 'column' }}>
          <Box
            sx={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
              px: { xs: 2, md: 0.5 }, pt: { xs: 1.75, md: 0 }, pb: { xs: 0.5, md: 1 },
              borderBottom: { xs: 0, md: 2 }, borderColor: 'primary.main',
            }}
          >
            <Typography variant="h2" sx={{ fontSize: { xs: 13, md: 16 }, fontWeight: { xs: 600, md: 800 }, color: { xs: 'brand.ink2', md: 'text.primary' } }}>
              {longDay(date)}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
              {brl(rows.filter((r) => r.amountCents > 0).reduce((a, r) => a + r.amountCents, 0))}
            </Typography>
          </Box>
          {rows.map((t) => (
            <TransactionRow
              key={t.id}
              t={t}
              colors={colors}
              personSlot={renderPerson(t)}
              onPatch={(p) => onPatch(t, p)}
              onToggleSaved={() => onToggleSaved(t)}
              onDelete={() => onDelete(t)}
              selecting={selecting}
              selected={!!selected?.has(t.id)}
              onSelect={onSelect && (() => onSelect(t))}
              onLongPress={onLongPress && (() => onLongPress(t))}
            />
          ))}
        </Box>
      ))}
      {!selecting && (
        <Typography variant="caption" color="text.secondary" sx={{ display: { md: 'none' }, px: 2, py: 1.5 }}>
          Deslize uma compra para a esquerda para guardar a sua parte. Toque e segure para selecionar várias e ver a soma.
        </Typography>
      )}
      {/* espaço para a barra da seleção não cobrir as últimas compras */}
      {selecting && <Box aria-hidden="true" sx={{ height: { xs: 190, md: 130 } }} />}
    </Box>
  );
}
