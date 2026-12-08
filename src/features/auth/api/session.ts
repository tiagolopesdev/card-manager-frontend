import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export const useLogin = (opts: { onSuccess?: () => void } = {}) =>
  useMutation({ mutationFn: (password: string) => api.post<void>('/auth', { password }), onSuccess: opts.onSuccess });

export const useLogout = (opts: { onSuccess?: () => void } = {}) =>
  useMutation({ mutationFn: () => api.delete('/auth'), onSuccess: opts.onSuccess });
