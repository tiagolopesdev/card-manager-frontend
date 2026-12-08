/**
 * Regras de negócio das movimentações. Não conhece outras features:
 * quem precisa combinar dados (importação, regras, pessoas, pagamentos)
 * faz isso nas rotas em src/app/api, chamando estas funções.
 */
import mongoose from 'mongoose';
import { z } from 'zod';
import { ME } from '@/config/constants';
import { HttpError } from '@/lib/errors';
import { CATEGORY_NAMES, categorize } from '../lib/categories';
import type { KeyedRow } from '../lib/nubank-csv';
import { checkShares, hasMyShare, isSettled, legacyShares } from '../lib/shares';
import { summarize } from '../lib/summary';
import { normalizeTitle } from '../lib/title';
import type { Share, Transaction as TransactionDTO, TransactionFilters } from '../types';
import { Transaction, type TransactionFields } from './transaction.model';

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'id inválido');
type Lean = TransactionFields & { _id: unknown };

const sharesOf = (t: Lean): Share[] =>
  t.shares?.length
    ? t.shares.map((s) => ({ person: s.person, cents: s.cents, paidCents: s.paidCents ?? 0 }))
    : legacyShares(t.amountCents, t.person ?? ME, !!t.half, !!t.saved);

export const toDTO = (t: Lean): TransactionDTO => ({
  id: String(t._id),
  date: t.date,
  title: t.title,
  amountCents: t.amountCents,
  fatura: t.fatura,
  kind: t.kind,
  category: t.category ?? categorize(t.title), // registros antigos não tinham categoria
  shares: sharesOf(t),
  saved: !!t.saved,
  savedAt: t.savedAt ? new Date(t.savedAt).toISOString() : null,
  note: t.note ?? '',
});

// ---------- migração ----------
/**
 * Converte compras do modelo anterior (person + half) em partes.
 * Compras já guardadas por inteiro ficam com a parte dos outros como paga.
 * Devolve quantas foram convertidas (0 quando já estava tudo migrado).
 */
export async function migrateToShares() {
  const legacy = await Transaction.find({ $or: [{ shares: { $exists: false } }, { shares: { $size: 0 } }] }).lean<Lean[]>();
  if (!legacy.length) return 0;
  await Transaction.bulkWrite(
    legacy.map((t) => ({
      updateOne: {
        filter: { _id: t._id },
        update: { $set: { shares: sharesOf(t) }, $unset: { person: '', half: '' } },
      },
    })),
  );
  return legacy.length;
}

// ---------- importação ----------
export interface RowToInsert extends KeyedRow {
  shares: Array<{ person: string; cents: number }>;
}

/**
 * Grava só as linhas que ainda não existem (upsert com $setOnInsert no
 * índice único key+occurrence). Devolve os índices das linhas novas.
 */
export async function insertNewRows(rows: RowToInsert[], meta: { fatura: string; filename: string }) {
  if (!rows.length) return { inserted: [] as number[] };
  const result = await Transaction.bulkWrite(
    rows.map((r) => ({
      updateOne: {
        filter: { key: r.key, occurrence: r.occurrence },
        update: {
          $setOnInsert: {
            date: r.date,
            title: r.title,
            amountCents: r.amountCents,
            fatura: meta.fatura,
            kind: r.amountCents < 0 ? 'credit' : 'purchase',
            category: categorize(r.title),
            categoryManual: false,
            key: r.key,
            occurrence: r.occurrence,
            shares: (r.amountCents > 0 ? r.shares : [{ person: ME, cents: 0 }]).map((s) => ({ ...s, paidCents: 0 })),
            saved: false,
            savedAt: null,
            note: '',
            importedFrom: meta.filename,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  return { inserted: Object.keys(result.upsertedIds ?? {}).map(Number) };
}

// ---------- consultas ----------
export async function listFaturas() {
  const list = await Transaction.aggregate<{ _id: string; count: number; totalCents: number }>([
    { $group: { _id: '$fatura', count: { $sum: 1 }, totalCents: { $sum: { $cond: [{ $gt: ['$amountCents', 0] }, '$amountCents', 0] } } } },
    { $sort: { _id: -1 } },
  ]);
  return list.map((f) => ({ fatura: f._id, count: f.count, totalCents: f.totalCents }));
}

export const filtersSchema = z.object({
  fatura: z.string().optional(),
  status: z.enum(['pending', 'saved', 'all']).default('all'),
  person: z.string().optional(),
  q: z.string().max(100).optional(),
});

const withPerson = (person: string) => ({ shares: { $elemMatch: { person, cents: { $gt: 0 } } } });

export async function listTransactions(input: Partial<TransactionFilters>) {
  const q = filtersSchema.parse(input);
  const filter: Record<string, unknown> = {};
  if (q.fatura && q.fatura !== 'all') filter.fatura = q.fatura;
  if (q.status !== 'all') filter.kind = 'purchase';
  if (q.person) Object.assign(filter, withPerson(q.person));
  let items = (await Transaction.find(filter).sort({ date: -1, title: 1 }).lean<Lean[]>()).map(toDTO);
  if (q.status !== 'all') {
    const wantSettled = q.status === 'saved';
    items = items.filter((t) => isSettled(t.amountCents, t.shares, t.saved) === wantSettled);
  }
  if (q.q) {
    const needle = normalizeTitle(q.q);
    items = items.filter((t) => normalizeTitle(t.title).includes(needle));
  }
  return items;
}

export async function getSummary(fatura: string, people: string[]) {
  const filter = fatura && fatura !== 'all' ? { fatura } : {};
  const items = (await Transaction.find(filter).lean<Lean[]>()).map(toDTO);
  return summarize(items, people);
}

/** Compras da fatura em que a pessoa tem parte. */
export async function listForPerson(person: string, fatura: string) {
  const items = await Transaction.find({ fatura, kind: 'purchase', ...withPerson(person) }).sort({ date: 1, title: 1 }).lean<Lean[]>();
  return items.map(toDTO);
}

/** Compras de várias faturas, para o histórico. */
export async function listForFaturas(faturas: string[]) {
  const items = await Transaction.find({ fatura: { $in: faturas }, kind: 'purchase' }).lean<Lean[]>();
  return items.map(toDTO);
}

/** Compras pendentes que são só suas (candidatas às regras automáticas). */
export async function listPendingMine(fatura?: string) {
  const filter: Record<string, unknown> = { saved: false, kind: 'purchase' };
  if (fatura) filter.fatura = fatura;
  const items = (await Transaction.find(filter).lean<Lean[]>()).map(toDTO);
  return items
    .filter((t) => t.shares.length === 1 && t.shares[0].person === ME)
    .map((t) => ({ id: t.id, title: t.title, amountCents: t.amountCents }));
}

export const countByPerson = (person: string) => Transaction.countDocuments(withPerson(person));

/** Partes de uma pessoa que ainda faltam pagar na fatura, da compra mais antiga para a mais nova. */
export async function pendingSharesFor(person: string, fatura: string) {
  const items = await listForPerson(person, fatura);
  return items.flatMap((t) => {
    const s = t.shares.find((x) => x.person === person)!;
    const left = s.cents - Math.min(s.paidCents, s.cents);
    return left > 0 ? [{ transactionId: t.id, date: t.date, title: t.title, cents: s.cents, leftCents: left }] : [];
  });
}

// ---------- alterações ----------
export const patchSchema = z
  .object({
    shares: z.array(z.object({ person: z.string().trim().min(1).max(30), cents: z.number().int().min(0) })).min(1).max(10).optional(),
    saved: z.boolean().optional(),
    note: z.string().max(200).optional(),
    category: z.enum(CATEGORY_NAMES as [string, ...string[]]).optional(),
  })
  .strict();

/**
 * Atualiza uma compra. Ao mudar a divisão, o que cada pessoa já pagou é
 * preservado; não dá para tirar ou reduzir a parte de quem já pagou mais
 * do que a nova parte (apague o pagamento antes).
 */
export async function updateTransaction(id: string, input: unknown) {
  const body = patchSchema.parse(input);
  const current = await Transaction.findById(objectId.parse(id)).lean<Lean>();
  if (!current) throw new HttpError(404, 'Movimentação não encontrada.');
  const update: Record<string, unknown> = {};

  if (body.shares) {
    if (current.kind !== 'purchase') throw new HttpError(400, 'Créditos e pagamentos não podem ser divididos.');
    const shares = body.shares.filter((s) => s.cents > 0 || s.person === ME);
    const problem = checkShares(current.amountCents, shares);
    if (problem) throw new HttpError(400, problem.message);
    const before = sharesOf(current);
    for (const old of before) {
      if (old.person === ME || old.paidCents <= 0) continue;
      const next = shares.find((s) => s.person === old.person);
      if (!next || next.cents < old.paidCents) {
        throw new HttpError(409, `${old.person} já pagou R$ ${(old.paidCents / 100).toFixed(2).replace('.', ',')} desta compra. Apague o pagamento antes de diminuir a parte dela.`);
      }
    }
    update.shares = shares.filter((s) => s.cents > 0).map((s) => ({
      person: s.person,
      cents: s.cents,
      paidCents: s.person === ME ? 0 : (before.find((o) => o.person === s.person)?.paidCents ?? 0),
    }));
    if (!(update.shares as Share[]).some((s) => s.person === ME)) update.saved = false;
  }
  if (body.saved !== undefined) {
    if (body.saved && !hasMyShare((update.shares as Share[]) ?? sharesOf(current))) {
      throw new HttpError(400, 'Esta compra não tem parte sua. Registre o pagamento de quem deve em Pessoas.');
    }
    update.saved = body.saved;
    update.savedAt = body.saved ? new Date() : null;
  }
  if (body.note !== undefined) update.note = body.note;
  if (body.category) Object.assign(update, { category: body.category, categoryManual: true });

  const t = await Transaction.findByIdAndUpdate(current._id, { $set: update, $unset: { person: '', half: '' } }, { new: true }).lean<Lean>();
  return toDTO(t!);
}

/** Marca/desmarca a SUA parte como guardada (compras sem parte sua são ignoradas). */
export async function setSaved(ids: string[], saved: boolean) {
  const valid = z.array(objectId).max(2000).parse(ids);
  const r = await Transaction.updateMany(
    { _id: { $in: valid }, kind: 'purchase', shares: { $elemMatch: { person: ME, cents: { $gt: 0 } } } },
    { saved, savedAt: saved ? new Date() : null },
  );
  return { updated: r.modifiedCount };
}

/** Reatribui compras que eram só suas (usado pelas regras). */
export async function reassign(changes: Array<{ id: string; person: string; half: boolean }>) {
  if (!changes.length) return { updated: 0 };
  const docs = await Transaction.find({ _id: { $in: changes.map((c) => c.id) } }, { amountCents: 1 }).lean<Lean[]>();
  const amount = new Map(docs.map((d) => [String(d._id), d.amountCents]));
  await Transaction.bulkWrite(
    changes.map((c) => ({
      updateOne: {
        filter: { _id: c.id },
        update: { $set: { shares: legacyShares(amount.get(c.id) ?? 0, c.person, c.half, false) }, $unset: { person: '', half: '' } },
      },
    })),
  );
  return { updated: changes.length };
}

/** Soma (ou subtrai, com sign = -1) valores pagos nas partes de uma pessoa. */
export async function applyAllocations(person: string, allocations: Array<{ transactionId: string; cents: number }>, sign: 1 | -1 = 1) {
  if (!allocations.length) return;
  await Transaction.bulkWrite(
    allocations.map((a) => ({
      updateOne: {
        filter: { _id: a.transactionId },
        update: { $inc: { 'shares.$[s].paidCents': sign * a.cents } },
        arrayFilters: [{ 's.person': person }],
      },
    })),
  );
  if (sign < 0) {
    // nunca deixa um valor pago negativo (ex.: compra apagada e recriada)
    await Transaction.updateMany(
      { _id: { $in: allocations.map((a) => a.transactionId) } },
      { $max: { 'shares.$[s].paidCents': 0 } },
      { arrayFilters: [{ 's.paidCents': { $lt: 0 } }] },
    );
  }
}

export async function deleteTransaction(id: string) {
  const t = await Transaction.findById(objectId.parse(id)).lean<Lean>();
  if (!t) throw new HttpError(404, 'Movimentação não encontrada.');
  if (sharesOf(t).some((s) => s.person !== ME && s.paidCents > 0)) {
    throw new HttpError(409, 'Esta compra tem pagamento registrado. Apague o pagamento em Pessoas antes de excluir.');
  }
  await Transaction.deleteOne({ _id: t._id });
}
