import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { categorize } from '../../src/features/transactions/lib/categories';
import { faturaFromFile, parseNubankCsv, withKeys } from '../../src/features/transactions/lib/nubank-csv';
import { canSelect, selectionTotal } from '../../src/features/transactions/lib/selection';
import { checkShares, equalShares, guardedCents, isSettled, legacyShares } from '../../src/features/transactions/lib/shares';
import { summarize } from '../../src/features/transactions/lib/summary';
import { normalizeTitle, splitInstallment } from '../../src/features/transactions/lib/title';
import { parseBRL } from '../../src/utils/format';

const csv = readFileSync(new URL('../fixtures/Nubank_2026-12-17.csv', import.meta.url), 'utf8');

test('lê o CSV real do Nubank', () => {
  const rows = parseNubankCsv(csv);
  assert.equal(rows.length, 69);
  assert.deepEqual(rows[0], { date: '2026-12-04', title: 'F C Racoes - Parcela 1/2', amountCents: 6250 });
  assert.equal(rows.find((r) => r.title === 'Pagamento recebido')?.amountCents, -388055);
  const total = rows.filter((r) => r.amountCents > 0).reduce((a, r) => a + r.amountCents, 0);
  assert.equal(total, 457454);
});

test('converte valores brasileiros', () => {
  assert.equal(parseBRL('62,50'), 6250);
  assert.equal(parseBRL('- 3.880,55'), -388055);
  assert.equal(parseBRL('1.234,5'), 123450);
  assert.equal(parseBRL('62.50'), 6250);
  assert.equal(parseBRL('R$ 10,00'), 1000);
  assert.ok(Number.isNaN(parseBRL('abc')));
});

test('duplicidade: mesma compra em datas diferentes é distinta', () => {
  const ros = withKeys(parseNubankCsv(csv)).filter((r) => r.title === 'Mp *Rosilenemayra');
  assert.equal(ros.length, 2);
  assert.notEqual(ros[0].key, ros[1].key);
});

test('duplicidade: linhas idênticas viram ocorrências 1 e 2', () => {
  const rows = withKeys(parseNubankCsv('date,title,amount\n2026-11-16,V F de Sousa Pa,"8,00"\n2026-11-16,V F de Sousa Pa,"8,00"\n'));
  assert.equal(rows[0].key, rows[1].key);
  assert.deepEqual(rows.map((r) => r.occurrence), [1, 2]);
});

test('duplicidade: reimportar gera as mesmas chaves', () => {
  const a = withKeys(parseNubankCsv(csv)).map((r) => `${r.key}#${r.occurrence}`);
  assert.deepEqual(a, withKeys(parseNubankCsv(csv)).map((r) => `${r.key}#${r.occurrence}`));
  assert.equal(new Set(a).size, a.length);
});

test('rejeita arquivo sem as colunas esperadas', () => {
  assert.throws(() => parseNubankCsv('data,descricao,valor\n2026-01-01,x,1'), /date, title e amount/);
});

test('fatura e vencimento pelo nome do arquivo', () => {
  assert.deepEqual(faturaFromFile('Nubank_2026-12-17.csv', []), { fatura: '2026-12', dueDate: '2026-12-17' });
  assert.deepEqual(faturaFromFile('fatura.csv', [{ date: '2026-12-04', title: 'x', amountCents: 1 }]), { fatura: '2027-01', dueDate: null });
});

test('títulos e parcelas', () => {
  assert.equal(normalizeTitle('F C Racoes - Parcela 2/2'), 'f c racoes');
  assert.equal(normalizeTitle('Farmácia  São João'), 'farmacia sao joao');
  assert.deepEqual(splitInstallment('Athos Academia - Parcela 9/10'), { base: 'Athos Academia', current: 9, total: 10 });
  assert.deepEqual(splitInstallment('Ki Preco'), { base: 'Ki Preco', current: null, total: null });
});

test('categorias sugeridas pelo nome', () => {
  assert.equal(categorize('Ferreira Supermercados'), 'Mercado');
  assert.equal(categorize('Burger King'), 'Restaurantes');
  assert.equal(categorize('Farmacias Pa*Paguemeno'), 'Farmácia');
  assert.equal(categorize('F C Racoes - Parcela 1/2'), 'Pet');
  assert.equal(categorize('Mercado*Mercadolivre - Parcela 2/10'), 'Compras');
  assert.equal(categorize('Guarana da Amazonia Am'), 'Mercado');
  assert.equal(categorize('Ebn*Spotify'), 'Assinaturas');
  assert.equal(categorize('IOF de compra internacional'), 'Taxas');
  assert.equal(categorize('Mp *Rosilenemayra'), 'Outros');
});

test('migração: modelo antigo (pessoa/metade/guardado) vira partes', () => {
  assert.deepEqual(legacyShares(1000, 'Eu', false, false), [{ person: 'Eu', cents: 1000, paidCents: 0 }]);
  assert.deepEqual(legacyShares(1000, 'Mãe', false, true), [{ person: 'Mãe', cents: 1000, paidCents: 1000 }]);
  assert.deepEqual(legacyShares(101, 'Mãe', true, false), [{ person: 'Eu', cents: 50, paidCents: 0 }, { person: 'Mãe', cents: 51, paidCents: 0 }]);
});

test('partes iguais e validação da divisão', () => {
  assert.deepEqual(equalShares(20000, ['Eu', 'Mãe']), [{ person: 'Eu', cents: 10000 }, { person: 'Mãe', cents: 10000 }]);
  assert.deepEqual(equalShares(100, ['Eu', 'Mãe', 'Ana']).map((x) => x.cents), [34, 33, 33]);
  assert.equal(checkShares(20000, [{ person: 'Eu', cents: 15000 }, { person: 'Mãe', cents: 5000 }]), null);
  assert.match(checkShares(20000, [{ person: 'Eu', cents: 15000 }])!.message, /soma/);
  assert.match(checkShares(200, [{ person: 'Eu', cents: 100 }, { person: 'Eu', cents: 100 }])!.message, /uma vez/);
  assert.match(checkShares(200, [{ person: 'Eu', cents: 300 }, { person: 'Mãe', cents: -100 }])!.message, /negativos/);
});

test('caixinha: sua parte guardada + o que os outros pagaram', () => {
  const racao = [{ person: 'Eu', cents: 10000, paidCents: 0 }, { person: 'Mãe', cents: 10000, paidCents: 0 }];
  assert.equal(guardedCents(racao, true), 10000); // dividir não guarda a parte dela
  assert.equal(isSettled(20000, racao, true), false);
  const paga = [{ person: 'Eu', cents: 10000, paidCents: 0 }, { person: 'Mãe', cents: 10000, paidCents: 10000 }];
  assert.equal(isSettled(20000, paga, true), true);

  const s = summarize(
    [
      { amountCents: 20000, shares: racao, saved: true },
      { amountCents: 5000, shares: [{ person: 'Mãe', cents: 5000, paidCents: 2000 }], saved: false },
      { amountCents: 1000, shares: [{ person: 'Eu', cents: 1000, paidCents: 0 }], saved: false },
      { amountCents: -5000, shares: [{ person: 'Eu', cents: 0, paidCents: 0 }], saved: false },
    ],
    ['Eu', 'Mãe'],
  );
  assert.equal(s.totalCents, 26000);
  assert.equal(s.savedCents, 12000);
  assert.equal(s.pendingCents, 14000);
  assert.equal(s.pendingCount, 3);
  const eu = s.byPerson.find((p) => p.person === 'Eu')!;
  const mae = s.byPerson.find((p) => p.person === 'Mãe')!;
  assert.deepEqual([eu.totalCents, eu.savedCents, eu.pendingCents], [11000, 10000, 1000]);
  assert.deepEqual([mae.totalCents, mae.savedCents, mae.pendingCents], [15000, 2000, 13000]);
});

test('soma da seleção: só a sua parte, ignora o que não pode ser guardado', () => {
  const base = { fatura: '2026-12', date: '2026-12-03', category: 'Outros', note: '', kind: 'purchase' as const, saved: false };
  const items = [
    { ...base, id: 'ki', title: 'Ki Preco', amountCents: 1698, shares: [{ person: 'Eu', cents: 1698, paidCents: 0 }] },
    { ...base, id: 'racoes', title: 'F C Racoes', amountCents: 6250, shares: [{ person: 'Eu', cents: 3125, paidCents: 0 }, { person: 'Mãe', cents: 3125, paidCents: 0 }] },
    { ...base, id: 'mae', title: 'F C Racoes', amountCents: 1500, shares: [{ person: 'Mãe', cents: 1500, paidCents: 0 }] },
    { ...base, id: 'feito', title: 'Spotify', amountCents: 2390, saved: true, shares: [{ person: 'Eu', cents: 2390, paidCents: 0 }] },
  ];
  assert.equal(canSelect(items[2]), false);
  assert.equal(canSelect(items[3]), false);
  const r = selectionTotal(items as never, new Set(['ki', 'racoes', 'mae', 'feito', 'escondida']));
  assert.deepEqual(r, { ids: ['ki', 'racoes'], count: 2, cents: 1698 + 3125, splitCount: 1 });
});
