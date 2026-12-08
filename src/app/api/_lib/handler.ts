import 'server-only';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAuthenticated } from '@/features/auth/server/session';
import { connectDb } from '@/lib/db';
import { HttpError } from '@/lib/errors';
import { ensureMigrated } from './migrations';

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;

/**
 * Envolve um Route Handler: exige login, conecta no MongoDB e transforma
 * erros em JSON. Retorne um objeto (vira JSON), um Response, ou nada (204).
 */
export function handler<C = unknown>(fn: Handler<C>, opts: { auth?: boolean; db?: boolean } = {}) {
  return async (req: Request, ctx: C) => {
    try {
      if (opts.auth !== false && !(await isAuthenticated())) throw new HttpError(401, 'Faça login novamente.');
      if (opts.db !== false) {
        await connectDb();
        await ensureMigrated();
      }
      const out = await fn(req, ctx);
      if (out instanceof Response) return out;
      if (out === undefined) return new NextResponse(null, { status: 204 });
      return NextResponse.json(out);
    } catch (err) {
      if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.issues[0]?.message ?? 'Dados inválidos.', issues: err.issues }, { status: 400 });
      }
      const name = (err as Error)?.name ?? '';
      console.error(err);
      if (/MongooseServerSelectionError|MongoServerSelectionError|MongoNetworkError/.test(name)) {
        return NextResponse.json({ error: 'Não foi possível conectar ao MongoDB. Confira MONGODB_URI.' }, { status: 503 });
      }
      return NextResponse.json({ error: 'Erro interno no servidor.' }, { status: 500 });
    }
  };
}

export const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);

export async function json(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, 'Corpo da requisição inválido.');
  }
}

export const faturaParam = z.string().regex(/^\d{4}-\d{2}$/, 'Fatura inválida.');
