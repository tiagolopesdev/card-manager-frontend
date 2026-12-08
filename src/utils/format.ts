const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
/** 123456 → "R$ 1.234,56" */
export const brl = (cents: number) => brlFmt.format(cents / 100);

/** "1.234,56", "1234.56" ou "R$ 10" → centavos (NaN se inválido). */
export function parseBRL(raw: string): number {
  let s = String(raw).replace(/\s|R\$/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) : Number.NaN;
}

export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** "2026-12" → "dezembro" */
export const faturaMonth = (f: string) => MONTHS[Number(f.split('-')[1]) - 1] ?? f;
/** "2026-12" → "dez" */
export const faturaShort = (f: string) => MONTHS_SHORT[Number(f.split('-')[1]) - 1] ?? f;
/** "2026-12" → "dezembro de 2026" */
export const faturaLong = (f: string) => `${faturaMonth(f)} de ${f.split('-')[0]}`;

/** "2026-12-03" → "03/12" */
export const dayMonth = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
/** "2026-12-03" → "Quinta, 3 de dezembro" (data local, sem fuso) */
export function longDay(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  const wd = new Date(y, m - 1, day).getDay();
  return `${WEEKDAYS[wd]}, ${day} de ${MONTHS[m - 1]}`;
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Remove acentos, caixa e espaços extras para comparar textos. */
export const normalizeText = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
