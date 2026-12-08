import { createRule, listRules, ruleInput } from '@/features/rules/server/rules.service';
import { handler, json } from '../_lib/handler';
import { assertPerson } from '../_lib/people';

export const GET = handler(() => listRules());

/** { match, person, half? } */
export const POST = handler(async (req) => {
  const body = ruleInput.parse(await json(req));
  await assertPerson(body.person);
  return createRule(body);
});
