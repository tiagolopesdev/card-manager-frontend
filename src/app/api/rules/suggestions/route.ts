import { ME } from '@/config/constants';
import { listPeopleNames } from '@/features/people/server/people.service';
import { findRule } from '@/features/rules/lib/match';
import { listRules } from '@/features/rules/server/rules.service';
import type { RuleSuggestion } from '@/features/rules/types';
import { listPendingMine } from '@/features/transactions/server/transactions.service';
import { faturaParam, handler, query } from '../../_lib/handler';

/** Compras pendentes da fatura que alguma regra passaria para outra pessoa. */
export const GET = handler(async (req): Promise<RuleSuggestion[]> => {
  const fatura = faturaParam.parse(query(req).fatura);
  const [rules, people, pending] = await Promise.all([listRules(), listPeopleNames(), listPendingMine(fatura)]);
  const byRule = new Map<string, RuleSuggestion>();
  for (const t of pending) {
    const r = findRule(t.title, rules, people);
    if (!r || r.person === ME) continue;
    const s = byRule.get(r.id) ?? { ruleId: r.id, match: r.match, person: r.person, half: r.half, count: 0, amountCents: 0, example: t.title };
    s.count++;
    s.amountCents += t.amountCents;
    byRule.set(r.id, s);
  }
  return [...byRule.values()].sort((a, b) => b.count - a.count);
});
