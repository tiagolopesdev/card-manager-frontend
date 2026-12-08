/**
 * Pessoas que usam o cartão e os recebimentos de cada uma.
 * "Eu" não fica gravado: é sempre o primeiro da lista.
 */
import mongoose from 'mongoose';
import { z } from 'zod';
import { ME, ME_COLOR, PEOPLE_PALETTE } from '@/config/constants';
import { HttpError } from '@/lib/errors';
import type { Allocation, Payment, Person } from '../types';
import { PaymentModel, type PaymentFields } from './payment.model';
import { PersonModel } from './person.model';

export const personName = z
  .string()
  .trim()
  .min(1, 'Digite um nome.')
  .max(30, 'Use até 30 caracteres.')
  .refine((v) => !v.includes('|'), 'Nome inválido.');

const ME_PERSON: Person = { name: ME, color: ME_COLOR };

/**
 * Migração única: a versão anterior guardava as pessoas num documento
 * "settings". Na primeira leitura, elas viram documentos de Person.
 */
async function migrateLegacy() {
  const db = mongoose.connection.db;
  if (!db) return;
  const meta = db.collection<{ _id: string }>('meta');
  if (await meta.findOne({ _id: 'people-v2' })) return;
  const legacy = await db.collection<{ _id: string; people?: string[] }>('settings').findOne({ _id: 'settings' });
  const names = (legacy?.people ?? []).filter((n) => n && n !== ME);
  for (const [i, name] of names.entries()) {
    await PersonModel.updateOne({ name }, { $setOnInsert: { name, color: PEOPLE_PALETTE[i % PEOPLE_PALETTE.length] } }, { upsert: true });
  }
  await meta.updateOne({ _id: 'people-v2' }, { $set: { at: new Date() } }, { upsert: true });
}

export async function listPeople(): Promise<Person[]> {
  await migrateLegacy();
  const stored = await PersonModel.find({}, { name: 1, color: 1 }).sort({ createdAt: 1 }).lean();
  return [ME_PERSON, ...stored.map((p) => ({ name: p.name, color: p.color }))];
}

export const listPeopleNames = async () => (await listPeople()).map((p) => p.name);

export async function addPerson(raw: string): Promise<Person> {
  const name = personName.parse(raw);
  if (name.toLowerCase() === ME.toLowerCase()) throw new HttpError(409, '"Eu" já é você.');
  const people = await listPeople();
  const existing = people.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing; // idempotente: escolher alguém que já existe não é erro
  const color = PEOPLE_PALETTE[(people.length - 1) % PEOPLE_PALETTE.length];
  await PersonModel.create({ name, color });
  return { name, color };
}

/** Quem chama garante que a pessoa não tem compras (ver rota DELETE /api/people/[name]). */
export async function removePerson(name: string) {
  if (name === ME) throw new HttpError(400, '"Eu" não pode ser removido.');
  await PersonModel.deleteOne({ name });
  await PaymentModel.deleteMany({ person: name });
}

// ---------- pagamentos ----------
type LeanPayment = PaymentFields & { _id: unknown };
const toPayment = (p: LeanPayment): Payment => ({
  id: String(p._id),
  person: p.person,
  fatura: p.fatura,
  amountCents: p.amountCents,
  date: p.date,
  note: p.note ?? '',
  allocations: (p.allocations ?? []).map((a) => ({ transactionId: a.transactionId, cents: a.cents })),
  creditCents: p.creditCents ?? 0,
});

/** O que a tela envia: as partes escolhidas (transactionIds) ou um valor livre (amountCents). */
export const paymentInput = z
  .object({
    fatura: z.string().regex(/^\d{4}-\d{2}$/),
    transactionIds: z.array(z.string()).min(1).max(500).optional(),
    amountCents: z.number().int().positive('Informe um valor maior que zero.').max(100_000_000).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    note: z.string().max(120).default(''),
  })
  .refine((v) => !!v.transactionIds !== !!v.amountCents, 'Escolha as partes pagas ou informe um valor.');

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

/** Grava o pagamento já com as partes que ele quita (calculadas por quem chama). */
export async function createPayment(data: {
  person: string;
  fatura: string;
  amountCents: number;
  allocations: Allocation[];
  creditCents: number;
  date?: string;
  note?: string;
}) {
  if (data.person === ME) throw new HttpError(400, 'Pagamentos são de outras pessoas.');
  const created = await PaymentModel.create({ ...data, date: data.date ?? today(), note: data.note ?? '' });
  return toPayment(created.toObject() as LeanPayment);
}

/** Apaga o pagamento e devolve-o, para quem chama desfazer as partes quitadas. */
export async function deletePayment(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'id inválido');
  const p = await PaymentModel.findByIdAndDelete(id).lean<LeanPayment>();
  if (!p) throw new HttpError(404, 'Pagamento não encontrado.');
  return toPayment(p);
}

export async function listPayments(filter: { person?: string; fatura: string }) {
  const q: Record<string, unknown> = { fatura: filter.fatura };
  if (filter.person) q.person = filter.person;
  const items = await PaymentModel.find(q).sort({ date: 1, createdAt: 1 }).lean<LeanPayment[]>();
  return items.map(toPayment);
}

/** Crédito (valor pago sem parte para quitar) por pessoa na fatura. */
export async function creditByPerson(fatura: string) {
  const rows = await PaymentModel.aggregate<{ _id: string; total: number }>([
    { $match: { fatura } },
    { $group: { _id: '$person', total: { $sum: { $ifNull: ['$creditCents', 0] } } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.total]));
}

/** Pagamentos da versão anterior, que ainda não sabem quais partes quitaram. */
export async function listLegacyPayments() {
  const items = await PaymentModel.find({ allocations: { $exists: false } }).sort({ date: 1, createdAt: 1 }).lean<LeanPayment[]>();
  return items.map(toPayment);
}

export async function setAllocations(id: string, allocations: Allocation[], creditCents: number) {
  await PaymentModel.updateOne({ _id: id }, { $set: { allocations, creditCents } });
}
