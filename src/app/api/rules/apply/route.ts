import { z } from 'zod';
import { listPeopleNames } from '@/features/people/server/people.service';
import { findRule } from '@/features/rules/lib/match';
import { listRules } from '@/features/rules/server/rules.service';
import { listPendingMine, reassign } from '@/features/transactions/server/transactions.service';
import { ME } from '@/config/constants';
import { handler, json } from '../../_lib/handler';

/** Aplica as regras às compras pendentes que estão como "Eu". { fatura?, ruleId? } */
export const POST = handler(async (req) => {
  const body = z.object({ fatura: z.string().optional(), ruleId: z.string().optional() }).parse(await json(req).catch(() => ({})));
  const [rules, people, pending] = await Promise.all([listRules(), listPeopleNames(), listPendingMine(body.fatura)]);
  const active = body.ruleId ? rules.filter((r) => r.id === body.ruleId) : rules;
  const changes = pending.flatMap((t) => {
    const r = findRule(t.title, active, people);
    return r && r.person !== ME ? [{ id: t.id, person: r.person, half: r.half }] : [];
  });
  return reassign(changes);
});
