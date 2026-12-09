'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useLogin } from '../api/session';

export function LoginForm({ redirectTo = '/' }: { redirectTo?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const login = useLogin({ onSuccess: () => router.replace(redirectTo) });

  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2.5, bgcolor: 'brand.surface' }}>
      <Paper
        component="form"
        elevation={0}
        sx={{ width: 'min(420px, 100%)', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 20px 50px rgba(16, 36, 27, 0.12)' }}
        onSubmit={(e) => {
          e.preventDefault();
          if (password) login.mutate(password);
        }}
      >
        <Box sx={{ bgcolor: 'brand.nav', color: '#fff', p: 3.5, display: 'grid', gap: 1.75 }}>
          <svg width="40" height="40" viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="7" width="26" height="17" rx="4" fill="#00A86B" /><rect x="2" y="11" width="26" height="4" fill="#10241B" /></svg>
          <Typography variant="h1" sx={{ fontSize: 28 }}>Meu cartão</Typography>
          <Typography sx={{ color: 'brand.navText', fontSize: 15 }}>Entre com a senha definida em APP_TOKEN.</Typography>
        </Box>
        <Box sx={{ p: 3.5, pt: 3, display: 'grid', gap: 1.75 }}>
          <TextField
            label="Senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
            error={!!login.error}
            helperText={login.error ? (login.error as Error).message : undefined}
            slotProps={{ formHelperText: { role: 'alert' } }}
            fullWidth
          />
          <Button type="submit" variant="contained" fullWidth disabled={login.isPending || !password}>
            {login.isPending ? 'Entrando…' : 'Entrar'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
