import { ME } from '@/config/constants';
import type { Share } from '../types';

/** Partes de uma compra antiga (modelo person/half), usada na migração e como fallback. */
export function legacyShares(amountCents: number, person: string, half: boolean, saved: boolean): Share[] {
  if (amountCents <= 0 || person === ME || !person) return [{ person: ME, cents: Math.max(0, amountCents), paidCents: 0 }];
  // antes, "guardado" valia para a compra inteira: a parte da outra pessoa conta como paga
  if (!half) return [{ person, cents: amountCents, paidCents: saved ? amountCents : 0 }];
  const mine = Math.floor(amountCents / 2);
  const theirs = amountCents - mine;
  return [
    { person: ME, cents: mine, paidCents: 0 },
    { person, cents: theirs, paidCents: saved ? theirs : 0 },
  ];
}

/** Partes iguais entre pessoas; os centavos que sobram vão para as primeiras. */
export function equalShares(amountCents: number, people: string[]) {
  const base = Math.floor(amountCents / people.length);
  const extra = amountCents - base * people.length;
  return people.map((person, i) => ({ person, cents: base + (i < extra ? 1 : 0) }));
}

export const myShareCents = (shares: Share[]) => shares.filter((s) => s.person === ME).reduce((a, s) => a + s.cents, 0);
export const hasMyShare = (shares: Share[]) => shares.some((s) => s.person === ME && s.cents > 0);
export const isSplit = (shares: Share[]) => shares.filter((s) => s.cents > 0).length > 1;

/** Quanto da compra já está na caixinha: sua parte (se guardada) + o que os outros pagaram. */
export function guardedCents(shares: Share[], saved: boolean) {
  return shares.reduce((a, s) => a + (s.person === ME ? (saved ? s.cents : 0) : Math.min(s.paidCents, s.cents)), 0);
}

export const isSettled = (amountCents: number, shares: Share[], saved: boolean) => guardedCents(shares, saved) >= amountCents;

export type SharesProblem = { message: string } | null;

/** Valida uma divisão: soma igual ao valor, sem pessoa repetida, sem valor negativo. */
export function checkShares(amountCents: number, shares: Array<{ person: string; cents: number }>): SharesProblem {
  if (!shares.length) return { message: 'Escolha ao menos uma pessoa.' };
  if (shares.some((s) => !Number.isInteger(s.cents) || s.cents < 0)) return { message: 'Os valores não podem ser negativos.' };
  const names = shares.map((s) => s.person);
  if (new Set(names).size !== names.length) return { message: 'Cada pessoa só pode aparecer uma vez.' };
  const sum = shares.reduce((a, s) => a + s.cents, 0);
  if (sum !== amountCents) return { message: 'A soma das partes precisa ser igual ao valor da compra.' };
  return null;
}
