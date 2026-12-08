import type { History, MonthTotal } from '../types';

export interface HistoryInputItem {
  fatura: string;
  date: string;
  title: string;
  amountCents: number;
  category: string;
  shares: Array<{ person: string; cents: number }>;
  guardedCents: number; // quanto desta compra já está na caixinha
}

type Split = (t: HistoryInputItem) => Array<[string, number]>;

const INSTALLMENT = /\s*-\s*Parcela\s*(\d+)\/(\d+)\s*$/i;

/** "2026-12" + 2 → "2027-02" */
export function addMonths(fatura: string, n: number) {
  const [y, m] = fatura.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Monta o histórico a partir das compras das faturas escolhidas (em ordem
 * crescente). Categorias, parcelas futuras e maiores gastos são da última.
 */
export function computeHistory(
  faturas: string[],
  items: HistoryInputItem[],
  people: Array<{ name: string; color: string }>,
  split: Split,
): History {
  const months: MonthTotal[] = faturas.map((fatura) => {
    const mine = items.filter((t) => t.fatura === fatura);
    const per = new Map<string, number>(people.map((p) => [p.name, 0]));
    for (const t of mine) for (const [p, c] of split(t)) per.set(p, (per.get(p) ?? 0) + c);
    return {
      fatura,
      totalCents: mine.reduce((a, t) => a + t.amountCents, 0),
      savedCents: mine.reduce((a, t) => a + t.guardedCents, 0),
      byPerson: [...per.entries()].map(([person, cents]) => ({ person, cents })),
    };
  });

  const last = months.at(-1);
  const prev = months.length > 1 ? months.at(-2)! : null;
  let headline: History['headline'] = null;
  if (last) {
    const totals = months.map((m) => m.totalCents);
    let biggestMover: NonNullable<History['headline']>['biggestMover'] = null;
    if (prev) {
      for (const p of last.byPerson) {
        const from = prev.byPerson.find((x) => x.person === p.person)?.cents ?? 0;
        const delta = p.cents - from;
        if (from > 0 && delta > 0 && (!biggestMover || delta / from > (biggestMover.toCents - biggestMover.fromCents) / biggestMover.fromCents)) {
          biggestMover = { person: p.person, fromCents: from, toCents: p.cents };
        }
      }
    }
    headline = {
      fatura: last.fatura,
      totalCents: last.totalCents,
      previous: prev ? { fatura: prev.fatura, totalCents: prev.totalCents } : null,
      changePct: prev && prev.totalCents ? Math.round(((last.totalCents - prev.totalCents) / prev.totalCents) * 100) : null,
      isMax: months.length > 1 && last.totalCents === Math.max(...totals),
      isMin: months.length > 1 && last.totalCents === Math.min(...totals),
      monthsCount: months.length,
      biggestMover,
    };
  }

  const lastItems = last ? items.filter((t) => t.fatura === last.fatura) : [];

  const cat = new Map<string, { cents: number; count: number }>();
  for (const t of lastItems) {
    const c = cat.get(t.category) ?? { cents: 0, count: 0 };
    c.cents += t.amountCents;
    c.count++;
    cat.set(t.category, c);
  }
  const categories = [...cat.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.cents - a.cents);

  const future = new Map<string, number>();
  for (const t of lastItems) {
    const m = t.title.match(INSTALLMENT);
    if (!m) continue;
    const left = Number(m[2]) - Number(m[1]);
    for (let k = 1; k <= left; k++) {
      const f = addMonths(last!.fatura, k);
      future.set(f, (future.get(f) ?? 0) + t.amountCents);
    }
  }
  const forecast = [...future.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fatura, cents]) => ({ fatura, cents }));

  const merch = new Map<string, { cents: number; count: number; installments: number }>();
  for (const t of lastItems) {
    const name = t.title.replace(INSTALLMENT, '');
    const v = merch.get(name) ?? { cents: 0, count: 0, installments: 0 };
    v.cents += t.amountCents;
    v.count++;
    if (INSTALLMENT.test(t.title)) v.installments++;
    merch.set(name, v);
  }
  const top = [...merch.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.cents - a.cents).slice(0, 6);

  return { months, people, headline, categories, forecast, top };
}
