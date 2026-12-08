'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLogin } from '../api/session';
import s from './login-form.module.css';

export function LoginForm({ redirectTo = '/' }: { redirectTo?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const login = useLogin({ onSuccess: () => router.replace(redirectTo) });

  return (
    <main className={s.page}>
      <form
        className={s.card}
        onSubmit={(e) => {
          e.preventDefault();
          if (password) login.mutate(password);
        }}
      >
        <div className={s.top}>
          <svg width="40" height="40" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="7" width="26" height="17" rx="4" fill="#00A86B" /><rect x="2" y="11" width="26" height="4" fill="#10241B" /></svg>
          <h1 style={{ fontSize: 28 }}>Meu cartão</h1>
          <p>Entre com a senha definida em APP_TOKEN.</p>
        </div>
        <div className={s.body}>
          <label className={s.label}>
            Senha
            <input className={s.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" />
          </label>
          {login.error && <p className={s.err} role="alert">{(login.error as Error).message}</p>}
          <Button type="submit" block disabled={login.isPending || !password}>{login.isPending ? 'Entrando…' : 'Entrar'}</Button>
        </div>
      </form>
    </main>
  );
}
