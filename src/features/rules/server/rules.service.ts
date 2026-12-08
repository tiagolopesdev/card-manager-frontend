import mongoose from 'mongoose';
import { z } from 'zod';
import { ME } from '@/config/constants';
import { HttpError } from '@/lib/errors';
import { normalizeText } from '@/utils/format';
import type { Rule } from '../types';
import { RuleModel, type RuleFields } from './rule.model';

type Lean = RuleFields & { _id: unknown };
const toRule = (r: Lean): Rule => ({ id: String(r._id), match: r.match, person: r.person, half: !!r.half });

/** Migração única das regras guardadas no antigo documento "settings". */
async function migrateLegacy() {
  const db = mongoose.connection.db;
  if (!db) return;
  const meta = db.collection<{ _id: string }>('meta');
  if (await meta.findOne({ _id: 'rules-v2' })) return;
  const legacy = await db.collection<{ _id: string; rules?: RuleFields[] }>('settings').findOne({ _id: 'settings' });
  for (const r of legacy?.rules ?? []) {
    if (r?.match && r?.person) await RuleModel.create({ match: r.match, person: r.person, half: !!r.half });
  }
  await meta.updateOne({ _id: 'rules-v2' }, { $set: { at: new Date() } }, { upsert: true });
}

export async function listRules() {
  await migrateLegacy();
  return (await RuleModel.find().sort({ createdAt: 1 }).lean<Lean[]>()).map(toRule);
}

export const ruleInput = z.object({
  match: z.string().trim().min(2, 'Use pelo menos 2 letras.').max(60),
  person: z.string().trim().min(1).max(30),
  half: z.boolean().default(false),
});

/** Cria a regra; se já existir uma para o mesmo texto, ela é substituída. Quem chama valida a pessoa. */
export async function createRule(input: unknown) {
  const body = ruleInput.parse(input);
  const n = normalizeText(body.match);
  const existing = (await listRules()).filter((r) => normalizeText(r.match) === n).map((r) => r.id);
  if (existing.length) await RuleModel.deleteMany({ _id: { $in: existing } });
  const created = await RuleModel.create({ ...body, half: body.person === ME ? false : body.half });
  return toRule(created.toObject() as Lean);
}

export async function deleteRule(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'id inválido');
  await RuleModel.deleteOne({ _id: id });
}

export const deleteRulesForPerson = (person: string) => RuleModel.deleteMany({ person });
