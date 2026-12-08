import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/components/login-form';
import { isAuthenticated } from '@/features/auth/server/session';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await isAuthenticated()) redirect('/');
  return <LoginForm />;
}
