import { deleteTransaction, patchSchema, updateTransaction } from '@/features/transactions/server/transactions.service';
import { handler, json } from '../../_lib/handler';
import { assertPeople } from '../../_lib/people';

type Ctx = { params: Promise<{ id: string }> };

/** { shares?: [{ person, cents }], saved?, note?, category? } */
export const PATCH = handler<Ctx>(async (req, { params }) => {
  const body = patchSchema.parse(await json(req));
  if (body.shares) await assertPeople(body.shares.map((s) => s.person));
  return updateTransaction((await params).id, body);
});

export const DELETE = handler<Ctx>(async (_req, { params }) => deleteTransaction((await params).id));
