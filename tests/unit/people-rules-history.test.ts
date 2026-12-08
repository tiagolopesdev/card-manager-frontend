import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addMonths, computeHistory } from '../../src/features/history/lib/compute';
import { allocateAmount, allocateSelected, statusOf } from '../../src/features/people/lib/allocate';
import { findRule } from '../../src/features/rules/lib/match';
import { categorize } from '../../src/features/transactions/lib/categories';
import { parseNubankCsv } from '../../src/features/transactions/lib/nubank-csv';
import { splitShares } from '../../src/features/transactions/lib/summary';

test('pagamento por partes escolhidas ou por valor livre (FIFO)', () => {
  const pending = [
    { transactionId: 'a', leftCents: 1000 },
    { transactionId: 'b', leftCents: 500 },
    { transactionId: 'c', leftCents: 700 },
  ];
  assert.deepEqual(allocateSelected(pending, ['c', 'a']), {
    allocations: [{ transactionId: 'a', cents: 1000 }, { transactionId: 'c', cents: 700 }],
    amountCents: 1700,
  });
  assert.deepEqual(allocateAmount(pending, 1200), {
    allocations: [{ transactionId: 'a', cents: 1000 }, { transactionId: 'b', cents: 200 }],
    creditCents: 0,
  });
  assert.equal(allocateAmount(pending, 2500).creditCents, 300);
  assert.deepEqual([statusOf(500, 500), statusOf(500, 200), statusOf(500, 0)], ['paid', 'partial', 'pending']);
});

test('regras: texto sem acento nem caixa, só pessoas cadastradas', () => {
  const rules = [
    { match: 'F C RAÇÕES', person: 'Mãe' },
    { match: 'burger', person: 'Ana' },
  ];
  assert.equal(findRule('F C Racoes - Parcela 1/2', rules, ['Eu', 'Mãe'])?.person, 'Mãe');
  assert.equal(findRule('Burger King', rules, ['Eu', 'Mãe']), undefined); // Ana não cadastrada
  assert.equal(findRule('Ki Preco', rules, ['Eu', 'Mãe', 'Ana']), undefined);
});

test('histórico: totais, manchete, categorias, parcelas futuras e maiores gastos', () => {
  const dez = parseNubankCsv(readFileSync(new URL('../fixtures/Nubank_2026-12-17.csv', import.meta.url), 'utf8'))
    .filter((r) => r.amountCents > 0)
    .map((r) => {
      const half = r.title.includes('Parcela');
      const shares = r.title.startsWith('F C Racoes')
        ? half ? [{ person: 'Eu', cents: Math.floor(r.amountCents / 2) }, { person: 'Mãe', cents: r.amountCents - Math.floor(r.amountCents / 2) }] : [{ person: 'Mãe', cents: r.amountCents }]
        : [{ person: 'Eu', cents: r.amountCents }];
      return { ...r, fatura: '2026-12', category: categorize(r.title), shares, guardedCents: 0 };
    });
  const nov = [{ fatura: '2026-11', date: '2026-10-20', title: 'Mercado X', amountCents: 300000, category: 'Mercado', shares: [{ person: 'Eu', cents: 300000 }], guardedCents: 300000 }];
  const h = computeHistory(['2026-11', '2026-12'], [...nov, ...dez], [{ name: 'Eu', color: '#000' }, { name: 'Mãe', color: '#f00' }], splitShares);

  assert.equal(h.months[1].totalCents, 457454);
  assert.equal(h.months[0].savedCents, 300000);
  assert.equal(h.months[1].savedCents, 0);
  assert.equal(h.months[1].byPerson.reduce((a, b) => a + b.cents, 0), 457454);
  assert.equal(h.headline?.isMax, true);
  assert.equal(h.headline?.changePct, 52);
  assert.equal(h.categories.reduce((a, c) => a + c.cents, 0), 457454);
  assert.equal(h.forecast[0].fatura, '2027-01');
  assert.equal(h.forecast[0].cents, 135161);
  assert.equal(h.forecast.at(-1)?.fatura, '2027-08');
  assert.equal(h.top[0].name, 'Arpoador');
  assert.equal(addMonths('2026-12', 2), '2027-02');
});
