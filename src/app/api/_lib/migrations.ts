import 'server-only';
import { allocateAmount } from '@/features/people/lib/allocate';
import { listLegacyPayments, setAllocations } from '@/features/people/server/people.service';
import { applyAllocations, migrateToShares, pendingSharesFor } from '@/features/transactions/server/transactions.service';

/**
 * Migrações de dados, uma vez por processo (são idempotentes):
 * 1. compras do modelo person/half viram partes;
 * 2. pagamentos antigos (sem partes quitadas) são distribuídos FIFO.
 */
let running: Promise<void> | null = null;

async function run() {
  await migrateToShares();
  for (const p of await listLegacyPayments()) {
    const pending = await pendingSharesFor(p.person, p.fatura);
    const { allocations, creditCents } = allocateAmount(pending, p.amountCents);
    await applyAllocations(p.person, allocations);
    await setAllocations(p.id, allocations, creditCents);
  }
}

export function ensureMigrated() {
  running ??= run().catch((e) => {
    running = null; // tenta de novo na próxima requisição
    throw e;
  });
  return running;
}
