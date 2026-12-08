import type { Metadata } from 'next';
import { PeopleView } from './_components/people-view';

export const metadata: Metadata = { title: 'Pessoas | Meu cartão' };

export default function PessoasPage() {
  return <PeopleView />;
}
