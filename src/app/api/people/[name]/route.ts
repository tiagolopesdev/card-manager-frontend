import { removePerson } from '@/features/people/server/people.service';
import { deleteRulesForPerson } from '@/features/rules/server/rules.service';
import { countByPerson } from '@/features/transactions/server/transactions.service';
import { HttpError } from '@/lib/errors';
import { plural } from '@/utils/format';
import { handler } from '../../_lib/handler';

type Ctx = { params: Promise<{ name: string }> };

/** Remove a pessoa, suas regras e recebimentos. Recusa se ainda houver compras dela. */
export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const name = decodeURIComponent((await params).name);
  const used = await countByPerson(name);
  if (used) throw new HttpError(409, `${name} tem ${plural(used, 'compra', 'compras')}. Passe-as para outra pessoa antes de remover.`);
  await deleteRulesForPerson(name);
  await removePerson(name);
});
