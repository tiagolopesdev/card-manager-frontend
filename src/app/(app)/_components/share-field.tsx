'use client';

import { notifyError } from '@/components/ui/notifications';
import { useAddPerson } from '@/features/people/api/add-person';
import { usePeople } from '@/features/people/api/get-people';
import { SharePicker, type SharePart } from '@/features/people/components/share-picker';

/**
 * SharePicker (feature de pessoas) ligado à lista de pessoas e ao cadastro.
 * Fica na camada app porque é usado dentro da lista de compras (outra feature).
 */
export function ShareField(props: {
  amountCents: number;
  shares: SharePart[];
  paid: Record<string, number>;
  onChange: (shares: SharePart[]) => void;
}) {
  const people = usePeople();
  const add = useAddPerson({ onError: notifyError });
  return <SharePicker {...props} people={people.data ?? [{ name: 'Eu', color: '#10241B' }]} onCreate={(name) => add.mutateAsync(name)} />;
}
