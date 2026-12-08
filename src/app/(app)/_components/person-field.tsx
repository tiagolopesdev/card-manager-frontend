'use client';

import { notifyError } from '@/components/ui/notifications';
import { useAddPerson } from '@/features/people/api/add-person';
import { usePeople } from '@/features/people/api/get-people';
import { PersonPicker, type PersonValue } from '@/features/people/components/person-picker';

/**
 * PersonPicker já ligado à lista de pessoas e ao cadastro. Fica na camada
 * app porque é usado dentro de outras features (fatura e regras).
 */
export function PersonField(props: {
  value: PersonValue;
  onChange: (v: PersonValue) => void;
  variant?: 'pill' | 'field';
  align?: 'left' | 'right';
  ariaLabel?: string;
}) {
  const people = usePeople();
  const add = useAddPerson({ onError: notifyError });
  return <PersonPicker {...props} people={people.data ?? [{ name: 'Eu', color: '#10241B' }]} onCreate={(name) => add.mutateAsync(name)} />;
}
