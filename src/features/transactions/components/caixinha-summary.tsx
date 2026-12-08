import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { ME } from '@/config/constants';
import { brl } from '@/utils/format';
import type { FaturaSummary } from '../types';
import s from './caixinha-summary.module.css';

/** Topo da fatura: quanto falta guardar e a caixinha dividida por pessoa. */
export function CaixinhaSummary({ summary, colors }: { summary: FaturaSummary; colors: Record<string, string> }) {
  const pct = summary.totalCents ? Math.round((summary.savedCents / summary.totalCents) * 100) : 0;
  const people = summary.byPerson.filter((p) => p.totalCents > 0);
  return (
    <section aria-label="Caixinha desta fatura" className={s.box}>
      <div className={s.lead}>
        <span className={s.label}>Falta guardar na caixinha</span>
        <span className={s.big}>{brl(summary.pendingCents)}</span>
        <span className={s.sub}>
          {summary.pendingCents === 0 && summary.totalCents > 0 ? (
            <span className={s.done}>Tudo guardado. </span>
          ) : null}
          de {brl(summary.totalCents)} em compras. Já guardado: {brl(summary.savedCents)} ({pct}%).
        </span>
      </div>
      <div className={s.right}>
        <CaixinhaBar
          label={`${pct}% guardado. ${people.map((p) => `${p.person}: ${brl(p.totalCents)}, falta ${brl(p.pendingCents)}`).join('; ')}`}
          segments={people.map((p) => ({ label: p.person, color: colors[p.person] ?? '#888', doneCents: p.savedCents, leftCents: p.pendingCents }))}
        />
        <div className={s.people}>
          {people.map((p) => (
            <div key={p.person} className={s.person} style={{ ['--c' as string]: colors[p.person] ?? '#888' }}>
              <span style={{ fontWeight: 600 }}>{p.person === ME ? 'Você' : p.person}</span>
              <b>{brl(p.totalCents)}</b>
              <span>{p.pendingCents ? `falta ${brl(p.pendingCents)}` : 'tudo guardado'}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
