import { Button } from '@/components/ui/button';
import { brl, plural } from '@/utils/format';
import type { RuleSuggestion } from '../types';
import s from './rules.module.css';

/** "3 compras da F C Racoes estão como suas. Pela sua regra, são da Mãe." */
export function RuleSuggestionBanner({
  suggestion,
  color,
  busy,
  onApply,
}: {
  suggestion: RuleSuggestion;
  color: string;
  busy: boolean;
  onApply: () => void;
}) {
  const who = suggestion.half ? `${suggestion.person} (metade)` : suggestion.person;
  const base = suggestion.example.replace(/\s*-\s*Parcela.*$/i, '');
  return (
    <div role="status" className={s.banner} style={{ ['--c' as string]: color }}>
      <p>
        {plural(suggestion.count, 'compra', 'compras')} de <b>{base}</b> ({brl(suggestion.amountCents)}) {suggestion.count === 1 ? 'está como sua' : 'estão como suas'}.
        Pela sua regra, {suggestion.count === 1 ? 'ela é' : 'elas são'} de {who}.
      </p>
      <Button variant="outline" size="small" disabled={busy} onClick={onApply}>Aplicar regra</Button>
    </div>
  );
}
