'use client';

import { useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ME } from '@/config/constants';
import { brl } from '@/utils/format';
import type { PersonBalance } from '../types';
import s from './people.module.css';

/** Lista de pessoas com o saldo na fatura; a selecionada abre o extrato. */
export function PeopleList({
  balances,
  selected,
  onSelect,
  onAdd,
}: {
  balances: PersonBalance[];
  selected: string;
  onSelect: (name: string) => void;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  // as outras pessoas primeiro, "Eu" por último
  const ordered = [...balances.filter((b) => b.name !== ME), ...balances.filter((b) => b.name === ME)];

  return (
    <>
      <div className={s.list}>
        {ordered.map((b) => {
          const pct = b.totalCents ? Math.round((b.paidCents / b.totalCents) * 100) : 0;
          return (
            <button
              key={b.name}
              type="button"
              className={s.item}
              aria-current={selected === b.name}
              style={{ ['--c' as string]: b.color }}
              onClick={() => onSelect(b.name)}
            >
              <Avatar name={b.name} color={b.color} size={44} />
              <span className={s.itemMain}>
                <span style={{ fontWeight: 600 }}>{b.name === ME ? 'Você' : b.name}</span>
                <span className={s.track} aria-hidden="true"><span className={s.fill} style={{ width: `${pct}%` }} /></span>
              </span>
              <span className={s.amount}>
                <b>{brl(b.owedCents)}</b>
                <span>{b.name === ME ? 'falta guardar' : b.owedCents ? 'a receber' : 'em dia'}</span>
              </span>
            </button>
          );
        })}
      </div>
      {adding ? (
        <form
          className={s.addForm}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await onAdd(name.trim()).then(() => {
              setName('');
              setAdding(false);
            }).catch(() => {});
          }}
        >
          <label className="sr-only" htmlFor="new-person">Nome</label>
          <input id="new-person" className={s.input} autoFocus value={name} maxLength={30} placeholder="Nome, por exemplo: Ana Paula" onChange={(e) => setName(e.target.value)} />
          <Button type="submit" size="small">Adicionar</Button>
          <Button variant="ghost" size="small" onClick={() => setAdding(false)}>Cancelar</Button>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)} style={{ alignSelf: 'start', borderStyle: 'dashed' }}>
          + Adicionar pessoa
        </Button>
      )}
    </>
  );
}
