export type Status = 'pending' | 'saved' | 'all';
export type Kind = 'purchase' | 'credit';

/**
 * Parte de uma compra. A soma das partes é o valor da compra.
 * Para "Eu", "guardado" é o campo saved da compra (botão de guardar).
 * Para as outras pessoas, paidCents é o que elas já pagaram (e foi para a caixinha).
 */
export interface Share {
  person: string;
  cents: number;
  paidCents: number;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  amountCents: number;
  fatura: string; // YYYY-MM
  kind: Kind;
  category: string;
  shares: Share[];
  saved: boolean; // a SUA parte já foi guardada
  savedAt: string | null;
  note: string;
}

export interface TransactionFilters {
  fatura: string;
  status: Status;
  person: string;
  q: string;
}

export interface PersonShare {
  person: string;
  totalCents: number;
  savedCents: number; // guardado (Eu) ou pago (outras pessoas)
  pendingCents: number;
}

export interface FaturaSummary {
  totalCents: number;
  savedCents: number;
  pendingCents: number;
  count: number;
  pendingCount: number;
  savedCount: number;
  byPerson: PersonShare[];
}

/** O que a tela pode mudar numa compra. Partes vão sem paidCents: o servidor preserva o que já foi pago. */
export interface TransactionPatch {
  shares?: Array<{ person: string; cents: number }>;
  saved?: boolean;
  note?: string;
  category?: string;
}
