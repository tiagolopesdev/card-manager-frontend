export interface MonthTotal {
  fatura: string;
  totalCents: number;
  savedCents: number;
  byPerson: Array<{ person: string; cents: number }>;
}

export interface Headline {
  fatura: string;
  totalCents: number;
  previous: { fatura: string; totalCents: number } | null;
  changePct: number | null; // vs fatura anterior
  isMax: boolean; // maior do período
  isMin: boolean; // menor do período
  monthsCount: number;
  biggestMover: { person: string; fromCents: number; toCents: number } | null;
}

export interface History {
  months: MonthTotal[];
  people: Array<{ name: string; color: string }>;
  headline: Headline | null;
  categories: Array<{ name: string; cents: number; count: number }>;
  forecast: Array<{ fatura: string; cents: number }>;
  top: Array<{ name: string; cents: number; count: number; installments: number }>;
}
