import type { Transaction } from '../types';
import { hasMyShare, myShareCents } from './shares';

/** Pode entrar na seleção: compra com parte sua que ainda não foi guardada. */
export const canSelect = (t: Pick<Transaction, 'kind' | 'saved' | 'shares'>) => t.kind === 'purchase' && !t.saved && hasMyShare(t.shares);

export interface SelectionTotal {
  ids: string[];
  count: number;
  cents: number; // soma da SUA parte de cada compra selecionada
  splitCount: number; // quantas são divididas (contam só a sua parte)
}

/** Soma das compras selecionadas que estão na lista (as escondidas pelos filtros não contam). */
export function selectionTotal(items: Transaction[], selected: ReadonlySet<string>): SelectionTotal {
  const chosen = items.filter((t) => selected.has(t.id) && canSelect(t));
  return {
    ids: chosen.map((t) => t.id),
    count: chosen.length,
    cents: chosen.reduce((a, t) => a + myShareCents(t.shares), 0),
    splitCount: chosen.filter((t) => myShareCents(t.shares) < t.amountCents).length,
  };
}
