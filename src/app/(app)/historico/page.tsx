import type { Metadata } from 'next';
import { HistoryView } from '@/features/history/components/history-view';

export const metadata: Metadata = { title: 'Histórico | Meu cartão' };

export default function HistoricoPage() {
  return <HistoryView />;
}
