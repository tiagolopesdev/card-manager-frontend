import { normalizeText } from '@/utils/format';

const INSTALLMENT = /\s*-\s*Parcela\s*(\d+)\/(\d+)\s*$/i;

/** "F C Racoes - Parcela 1/2" → { base: "F C Racoes", current: 1, total: 2 } */
export function splitInstallment(title: string) {
  const m = title.match(INSTALLMENT);
  return m
    ? { base: title.slice(0, m.index), current: Number(m[1]), total: Number(m[2]) }
    : { base: title, current: null, total: null };
}

/** Nome comparável: sem parcela, acentos ou caixa. */
export const normalizeTitle = (title: string) => normalizeText(title.replace(INSTALLMENT, ''));
