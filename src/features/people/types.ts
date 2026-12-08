export interface Person {
  name: string;
  color: string;
}

export interface Allocation {
  transactionId: string;
  cents: number;
}

/** Pagamento recebido de uma pessoa: vai para a caixinha e quita as partes em allocations. */
export interface Payment {
  id: string;
  person: string;
  fatura: string;
  amountCents: number;
  date: string; // YYYY-MM-DD
  note: string;
  allocations: Allocation[];
  creditCents: number; // valor que sobrou sem parte para quitar
}

/** Saldo de uma pessoa numa fatura. Para "Eu", owed é o que falta guardar. */
export interface PersonBalance extends Person {
  totalCents: number; // parte dela nas compras da fatura
  paidCents: number; // recebimentos registrados (para "Eu": já guardado)
  owedCents: number; // falta receber (para "Eu": falta guardar)
}

export type ItemStatus = 'paid' | 'partial' | 'pending';

/** Uma parte da pessoa numa compra. */
export interface StatementItem {
  transactionId: string;
  date: string;
  title: string;
  amountCents: number; // valor da compra
  shareCents: number; // parte da pessoa
  paidCents: number;
  split: boolean; // a compra está dividida com outras pessoas
  status: ItemStatus;
}

export interface PersonStatement {
  person: Person;
  fatura: string;
  totalCents: number;
  paidCents: number;
  owedCents: number;
  creditCents: number; // pagou a mais
  items: StatementItem[];
  payments: Payment[];
}
