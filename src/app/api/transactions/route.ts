import { listTransactions } from '@/features/transactions/server/transactions.service';
import { handler, query } from '../_lib/handler';

/** ?fatura=2026-12&status=pending|saved|all&person=Mãe&q=racoes */
export const GET = handler(async (req) => listTransactions(query(req)));
