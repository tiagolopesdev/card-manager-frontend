import { createHash } from 'node:crypto';
import { parseBRL } from '@/utils/format';

export interface CsvRow {
  date: string; // YYYY-MM-DD
  title: string;
  amountCents: number; // positivo = compra, negativo = crédito/pagamento
}

export interface KeyedRow extends CsvRow {
  key: string;
  occurrence: number;
}

export class CsvFormatError extends Error {}

/** Lê CSV respeitando aspas (os valores do Nubank vêm como "62,50"). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseNubankCsv(text: string): CsvRow[] {
  const raw = parseCsv(text);
  if (!raw.length) throw new CsvFormatError('Arquivo vazio.');
  const header = raw[0].map((h) => h.trim().toLowerCase());
  const iDate = header.indexOf('date');
  const iTitle = header.indexOf('title');
  const iAmount = header.indexOf('amount');
  if (iDate < 0 || iTitle < 0 || iAmount < 0) {
    throw new CsvFormatError('Não reconheci o arquivo: esperava as colunas date, title e amount do CSV da fatura do Nubank.');
  }
  return raw
    .slice(1)
    .map((r) => ({ date: (r[iDate] ?? '').trim(), title: (r[iTitle] ?? '').trim(), amountCents: parseBRL(r[iAmount] ?? '') }))
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.title && Number.isFinite(r.amountCents));
}

/**
 * Chave de duplicidade: data + título + valor. Linhas idênticas no mesmo
 * arquivo recebem occurrence 1, 2, 3… para não virarem uma só.
 */
export function withKeys(rows: CsvRow[]): KeyedRow[] {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    const key = createHash('sha1').update(`${r.date}|${r.title}|${r.amountCents}`).digest('hex');
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    return { ...r, key, occurrence };
  });
}

/**
 * Fatura (YYYY-MM) e vencimento pelo nome do arquivo "Nubank_2026-12-17.csv".
 * Sem data no nome: mês seguinte à última compra, vencimento desconhecido.
 */
export function faturaFromFile(filename: string, rows: CsvRow[]): { fatura: string; dueDate: string | null } {
  const m = filename.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { fatura: `${m[1]}-${m[2]}`, dueDate: `${m[1]}-${m[2]}-${m[3]}` };
  const last = rows.map((r) => r.date).sort().pop();
  const base = last ? new Date(`${last}T12:00:00`) : new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + 1);
  return { fatura: `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`, dueDate: null };
}
