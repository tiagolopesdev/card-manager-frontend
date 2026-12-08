'use client';

import { useState, type ReactNode } from 'react';
import { Dot } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import type { Rule } from '../types';
import s from './rules.module.css';

export interface RuleTarget {
  person: string;
  half: boolean;
}

/**
 * Regras "descrição contém X → pessoa". A escolha da pessoa chega por
 * renderPicker, para esta feature não depender da feature de pessoas.
 */
export function RulesPanel({
  rules,
  colors,
  defaultTarget,
  renderPicker,
  onCreate,
  onDelete,
  onApplyAll,
  applying,
}: {
  rules: Rule[];
  colors: Record<string, string>;
  defaultTarget: RuleTarget;
  renderPicker: (value: RuleTarget, onChange: (v: RuleTarget) => void) => ReactNode;
  onCreate: (r: { match: string } & RuleTarget) => Promise<unknown>;
  onDelete: (id: string) => void;
  onApplyAll: () => void;
  applying: boolean;
}) {
  const [match, setMatch] = useState('');
  const [target, setTarget] = useState<RuleTarget | null>(null);
  const value = target ?? defaultTarget;

  return (
    <section className={s.panel} aria-label="Regras automáticas">
      <div>
        <h2>Regras automáticas</h2>
        <p className={s.hint}>Ao importar, uma compra cuja descrição contém o texto já entra como da pessoa escolhida.</p>
      </div>
      {rules.length === 0 && <p className={s.hint}>Nenhuma regra ainda.</p>}
      {rules.map((r) => (
        <div key={r.id} className={s.rule}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            contém <b>{r.match}</b> → <Dot color={colors[r.person] ?? '#999'} /> {r.half ? `½ ${r.person}` : r.person}
          </span>
          <Button variant="ghost" size="small" onClick={() => onDelete(r.id)} aria-label={`Remover regra ${r.match}`}>Remover</Button>
        </div>
      ))}
      <form
        className={s.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (match.trim().length < 2) return;
          await onCreate({ match: match.trim(), ...value }).then(() => setMatch('')).catch(() => {});
        }}
      >
        <label className="sr-only" htmlFor="rule-match">Texto da descrição</label>
        <input id="rule-match" className={s.input} value={match} maxLength={60} placeholder="Texto, por exemplo: f c racoes" onChange={(e) => setMatch(e.target.value)} />
        <div className={s.picker}>{renderPicker(value, setTarget)}</div>
        <Button type="submit" size="small">Criar regra</Button>
      </form>
      {rules.length > 0 && (
        <Button variant="outline" size="small" style={{ alignSelf: 'start' }} disabled={applying} onClick={onApplyAll}>
          Aplicar regras às compras pendentes
        </Button>
      )}
    </section>
  );
}
