import { z } from 'zod';
import { checkPassword, endSession, isAuthenticated, startSession } from '@/features/auth/server/session';
import { HttpError } from '@/lib/errors';
import { handler, json } from '../_lib/handler';

/** Está logado? 204 = sim, 401 = não. */
export const GET = handler(
  async () => {
    if (!(await isAuthenticated())) throw new HttpError(401, 'Não autenticado.');
  },
  { auth: false, db: false },
);

/** Entrar: { password } → cookie de sessão. */
export const POST = handler(
  async (req) => {
    const { password } = z.object({ password: z.string().min(1).max(500) }).parse(await json(req));
    if (!checkPassword(password)) throw new HttpError(401, 'Senha incorreta.');
    await startSession();
  },
  { auth: false, db: false },
);

/** Sair. */
export const DELETE = handler(
  async () => {
    await endSession();
  },
  { auth: false, db: false },
);
