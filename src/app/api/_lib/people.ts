import 'server-only';
import { HttpError } from '@/lib/errors';
import { listPeopleNames } from '@/features/people/server/people.service';

/** Garante que a pessoa existe antes de atribuir uma compra ou regra a ela. */
export async function assertPerson(name: string | undefined) {
  if (!name) return;
  if (!(await listPeopleNames()).includes(name)) throw new HttpError(400, `"${name}" não está cadastrada.`);
}

export async function assertPeople(names: string[]) {
  const known = await listPeopleNames();
  const missing = names.find((n) => !known.includes(n));
  if (missing) throw new HttpError(400, `"${missing}" não está cadastrada.`);
}
