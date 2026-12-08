import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { env } from '@/config/env';

const SESSION_COOKIE = 'cm_session';
const MAX_AGE = 60 * 60 * 24 * 180; // 180 dias

/** Valor do cookie derivado da senha: trocar APP_TOKEN desconecta todos os aparelhos. */
const sessionValue = () => createHmac('sha256', env.appToken).update('card-manager-session-v1').digest('hex');

const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHmac('sha256', 'cmp').update(a).digest(), createHmac('sha256', 'cmp').update(b).digest());

export const checkPassword = (password: string) => safeEqual(password, env.appToken);

export async function isAuthenticated() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return !!value && safeEqual(value, sessionValue());
}

export async function startSession() {
  (await cookies()).set(SESSION_COOKIE, sessionValue(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
