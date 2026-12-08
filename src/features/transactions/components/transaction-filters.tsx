'use client';

import { useEffect, useState } from 'react';
import { Dot } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import type { Status } from '../types';
import s from './transaction-filters.module.css';

export function TransactionFilters({
  status,
  onStatus,
  counts,
  people,
  person,
  onPerson,
  bulkCount,
  onBulkSave,
}: {
  status: Status;
  onStatus: (s: Status) => void;
  counts: { pending: number; saved: number };
  people: Array<{ name: string; color: string }>;
  person: string;
  onPerson: (p: string) => void;
  bulkCount: number;
  onBulkSave: () => void;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <div className={s.bar}>
      <Segmented
        label="Situação"
        value={status}
        onChange={onStatus}
        options={[
          { value: 'pending', label: `Pendentes ${counts.pending}` },
          { value: 'saved', label: `Guardados ${counts.saved}` },
          { value: 'all', label: 'Todos' },
        ]}
      />
      <div role="group" aria-label="De quem" className={s.chips}>
        <button type="button" className={s.chip} aria-pressed={person === ''} onClick={() => onPerson('')}>Todos</button>
        {people.map((p) => (
          <button key={p.name} type="button" className={s.chip} aria-pressed={person === p.name} onClick={() => onPerson(person === p.name ? '' : p.name)}>
            <Dot color={p.color} />{p.name}
          </button>
        ))}
      </div>
      {bulkCount > 0 && (
        <Button
          variant="outline"
          size="small"
          className={s.end}
          style={armed ? { borderColor: 'var(--ink)' } : undefined}
          onClick={() => {
            if (!armed) return setArmed(true);
            setArmed(false);
            onBulkSave();
          }}
        >
          {armed ? `Confirmar: guardar sua parte em ${bulkCount}?` : 'Guardar sua parte das visíveis'}
        </Button>
      )}
    </div>
  );
}
