import { z } from 'zod';
import { addPerson, listPeople } from '@/features/people/server/people.service';
import { handler, json } from '../_lib/handler';

/** Pessoas cadastradas, "Eu" primeiro. */
export const GET = handler(() => listPeople());

/** { name } → cria (ou devolve, se já existir). */
export const POST = handler(async (req) => addPerson(z.object({ name: z.string() }).parse(await json(req)).name));
