import { normalizeText } from '@/utils/format';

const clean = (t: string) => normalizeText(t.replace(/\s*-\s*Parcela\s*\d+\/\d+\s*$/i, ''));

/** Primeira regra cujo texto aparece na descrição (sem acento/caixa), entre pessoas ainda cadastradas. */
export function findRule<R extends { match: string; person: string }>(title: string, rules: R[], people: string[]): R | undefined {
  const t = clean(title);
  return rules.find((r) => people.includes(r.person) && t.includes(clean(r.match)));
}
