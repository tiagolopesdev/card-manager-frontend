/**
 * Fluxo completo contra um MongoDB real, com as mesmas funções que as rotas
 * de src/app/api usam. Usa MONGODB_TEST_URI se definido; senão sobe um
 * MongoDB em memória (mongodb-memory-server baixa o binário na 1ª vez).
 * Roda com --conditions=react-server (npm run test:e2e) por causa do 'server-only'.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { ensureMigrated } from '../../src/app/api/_lib/migrations';
import { registerPayment, removePayment } from '../../src/app/api/_lib/payments';
import * as people from '../../src/features/people/server/people.service';
import { findRule } from '../../src/features/rules/lib/match';
import * as rules from '../../src/features/rules/server/rules.service';
import { faturaFromFile, parseNubankCsv, withKeys } from '../../src/features/transactions/lib/nubank-csv';
import { legacyShares } from '../../src/features/transactions/lib/shares';
import { Transaction } from '../../src/features/transactions/server/transaction.model';
import * as tx from '../../src/features/transactions/server/transactions.service';

const csv = readFileSync(new URL('../fixtures/Nubank_2026-12-17.csv', import.meta.url), 'utf8');
let stopMemory: (() => Promise<unknown>) | null = null;
const F = '2026-12';

before(async () => {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mem = await MongoMemoryServer.create();
    uri = mem.getUri();
    stopMemory = () => mem.stop();
  }
  await mongoose.connect(uri, { dbName: `card-manager-test-${Date.now()}` });
  await Transaction.init();
  const db = mongoose.connection.db!;
  // dados no formato das versões anteriores, para testar as migrações
  await db.collection('settings').insertOne({ _id: 'settings' as never, people: ['Eu', 'Mãe'], rules: [{ match: 'f c racoes', person: 'Mãe', half: true }] });
  await db.collection('transactions').insertMany([
    { date: '2026-11-01', title: 'Legado metade', amountCents: 1001, fatura: '2026-11', kind: 'purchase', key: 'l1', occurrence: 1, person: 'Mãe', half: true, saved: false },
    { date: '2026-11-02', title: 'Legado guardado', amountCents: 5000, fatura: '2026-11', kind: 'purchase', key: 'l2', occurrence: 1, person: 'Mãe', half: false, saved: true },
    { date: '2026-11-03', title: 'Legado da Mãe', amountCents: 3000, fatura: '2026-11', kind: 'purchase', key: 'l3', occurrence: 1, person: 'Mãe', half: false, saved: false },
  ]);
  await db.collection('payments').insertOne({ person: 'Mãe', fatura: '2026-11', amountCents: 3200, date: '2026-11-20', note: '' });
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await stopMemory?.();
});

/** Mesma composição de src/app/api/import/route.ts. */
async function importFile(filename: string, content: string) {
  const rows = withKeys(parseNubankCsv(content));
  const { fatura } = faturaFromFile(filename, rows);
  const [rs, names] = await Promise.all([rules.listRules(), people.listPeopleNames()]);
  const classified = rows.map((r) => {
    const rule = r.amountCents > 0 ? findRule(r.title, rs, names) : undefined;
    return { ...r, shares: legacyShares(r.amountCents, rule?.person ?? 'Eu', rule?.half ?? false, false).map(({ person, cents }) => ({ person, cents })) };
  });
  const { inserted } = await tx.insertNewRows(classified, { fatura, filename });
  return { fatura, added: inserted.length, duplicates: rows.length - inserted.length };
}

test('migra pessoas, regras, compras antigas e pagamentos antigos', async () => {
  await ensureMigrated();
  assert.deepEqual((await people.listPeople()).map((p) => p.name), ['Eu', 'Mãe']);
  assert.equal((await rules.listRules()).length, 1);

  const nov = await tx.listTransactions({ fatura: '2026-11' });
  const by = (t: string) => nov.find((x) => x.title === t)!;
  assert.deepEqual(by('Legado metade').shares.map((s) => [s.person, s.cents]), [['Eu', 500], ['Mãe', 501]]);
  assert.equal(by('Legado guardado').shares[0].paidCents, 5000); // guardado inteiro = parte dela paga
  // pagamento antigo de R$ 32,00: quita a metade (5,01) e 26,99 dos 30,00 (FIFO)
  assert.equal(by('Legado metade').shares[1].paidCents, 501);
  assert.equal(by('Legado da Mãe').shares[0].paidCents, 2699);
  const [p] = await people.listPayments({ person: 'Mãe', fatura: '2026-11' });
  assert.equal(p.allocations.length, 2);

  await ensureMigrated(); // idempotente
  assert.equal((await tx.migrateToShares()), 0);
});

test('importa sem duplicar, já dividindo pela regra', async () => {
  assert.deepEqual(await importFile('Nubank_2026-12-17.csv', csv), { fatura: F, added: 69, duplicates: 0 });
  assert.equal((await importFile('Nubank_2026-12-17.csv', csv)).added, 0);
  const racoes = await tx.listTransactions({ fatura: F, q: 'f c racoes' });
  assert.equal(racoes.length, 4);
  assert.ok(racoes.every((t) => t.shares.length === 2 && t.shares.some((s) => s.person === 'Mãe')));
});

test('dividir por valor fixo, guardar só a sua parte e regras de consistência', async () => {
  const [arpoador] = await tx.listTransactions({ fatura: F, q: 'arpoador' }); // R$ 512,05
  await people.addPerson('Ana Paula');
  const split = await tx.updateTransaction(arpoador.id, {
    shares: [{ person: 'Eu', cents: 31205 }, { person: 'Mãe', cents: 10000 }, { person: 'Ana Paula', cents: 10000 }],
  });
  assert.equal(split.shares.length, 3);
  await assert.rejects(tx.updateTransaction(arpoador.id, { shares: [{ person: 'Eu', cents: 100 }] }), /soma/);

  const before = await tx.getSummary(F, await people.listPeopleNames());
  await tx.updateTransaction(arpoador.id, { saved: true });
  const after = await tx.getSummary(F, await people.listPeopleNames());
  assert.equal(after.savedCents - before.savedCents, 31205); // só a sua parte entra
  assert.equal((await tx.listTransactions({ fatura: F, status: 'pending', q: 'arpoador' })).length, 1); // ainda falta a dos outros

  // compra só da Mãe: não dá para "guardar" por você
  const [farm] = await tx.listTransactions({ fatura: F, q: 'bigfort' });
  await tx.updateTransaction(farm.id, { shares: [{ person: 'Mãe', cents: farm.amountCents }] });
  await assert.rejects(tx.updateTransaction(farm.id, { saved: true }), /não tem parte sua/);
});

test('pagamento por partes escolhidas entra na caixinha e pode ser desfeito', async () => {
  const names = await people.listPeopleNames();
  const [arpoador] = await tx.listTransactions({ fatura: F, q: 'arpoador' });
  const before = await tx.getSummary(F, names);

  const pay = await registerPayment('Mãe', { fatura: F, transactionIds: [arpoador.id] });
  assert.equal(pay.amountCents, 10000);
  const after = await tx.getSummary(F, names);
  assert.equal(after.savedCents - before.savedCents, 10000);
  assert.equal(after.byPerson.find((p) => p.person === 'Mãe')!.savedCents - before.byPerson.find((p) => p.person === 'Mãe')!.savedCents, 10000);

  // a parte paga não pode ser reduzida abaixo do que ela já pagou
  await assert.rejects(
    tx.updateTransaction(arpoador.id, { shares: [{ person: 'Eu', cents: 46205 }, { person: 'Mãe', cents: 5000 }] }),
    /já pagou/,
  );
  // nem paga de novo
  await assert.rejects(registerPayment('Mãe', { fatura: F, transactionIds: [arpoador.id] }), /já foi paga/);

  await removePayment(pay.id);
  const undone = await tx.getSummary(F, names);
  assert.equal(undone.savedCents, before.savedCents);
});

test('pagamento por valor livre abate das partes mais antigas e guarda o excedente como crédito', async () => {
  const pending = await tx.pendingSharesFor('Ana Paula', F);
  assert.equal(pending.length, 1); // a parte dela no Arpoador
  const pay = await registerPayment('Ana Paula', { fatura: F, amountCents: 12000 });
  assert.deepEqual(pay.allocations.map((a) => a.cents), [10000]);
  assert.equal(pay.creditCents, 2000);
  assert.equal((await tx.pendingSharesFor('Ana Paula', F)).length, 0);
  await assert.rejects(tx.deleteTransaction(pending[0].transactionId), /pagamento registrado/);
});
