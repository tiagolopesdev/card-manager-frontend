'use client';

import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { notify, notifyError } from '@/components/ui/notifications';
import { useFaturaInfo } from '@/features/imports/api/import-csv';
import { usePeople } from '@/features/people/api/get-people';
import { useApplyRules, useRuleSuggestions } from '@/features/rules/api/rules';
import { RuleSuggestionBanner } from '@/features/rules/components/rule-suggestion-banner';
import { useFaturaSummary } from '@/features/transactions/api/get-summary';
import { useTransactions } from '@/features/transactions/api/get-transactions';
import { useDeleteTransaction } from '@/features/transactions/api/delete-transaction';
import { useSetSaved } from '@/features/transactions/api/set-saved';
import { useUpdateTransaction } from '@/features/transactions/api/update-transaction';
import { SelectionBar } from '@/features/transactions/components/selection-bar';
import { CaixinhaSummary } from '@/features/transactions/components/caixinha-summary';
import { FaturaHeader } from '@/features/transactions/components/fatura-header';
import { TransactionFilters } from '@/features/transactions/components/transaction-filters';
import { TransactionList } from '@/features/transactions/components/transaction-list';
import { canSelect, selectionTotal } from '@/features/transactions/lib/selection';
import type { Status, Transaction } from '@/features/transactions/types';
import { brl, plural } from '@/utils/format';
import { ShareField } from './share-field';
import { useSelectedFatura } from './use-selected-fatura';

const FILTERS_KEY = 'cm-filters-v2';

function readFilters(): { status?: Status; person?: string } {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(FILTERS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Tela da fatura: caixinha, sugestão de regra, filtros e compras por dia. */
export function FaturaView() {
  const { fatura, setFatura, faturas, isLoading, error } = useSelectedFatura();
  // filtros lembrados neste navegador (a tela só os mostra depois de carregar no cliente)
  const [status, setStatus] = useState<Status>(() => readFilters().status ?? 'pending');
  const [person, setPerson] = useState(() => readFilters().person ?? '');
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  useEffect(() => {
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify({ status, person }));
    } catch {
      /* sem localStorage */
    }
  }, [status, person]);

  // modo seleção: escolher compras para ver a soma e guardar de uma vez.
  // A seleção pertence a uma fatura: trocar de fatura começa do zero.
  const [selection, setSelection] = useState<{ fatura: string; ids: ReadonlySet<string> } | null>(null);
  const selecting = !!selection && selection.fatura === fatura;
  const selectedIds: ReadonlySet<string> = selecting ? selection.ids : new Set();
  const startSelecting = (ids: string[] = []) => setSelection({ fatura, ids: new Set(ids) });
  const stopSelecting = () => setSelection(null);
  const toggleSelected = (t: Transaction) => {
    const next = new Set(selectedIds);
    if (next.has(t.id)) next.delete(t.id);
    else next.add(t.id);
    setSelection({ fatura, ids: next });
  };
  // Esc sai da seleção
  useEffect(() => {
    if (!selecting) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && setSelection(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selecting]);

  const people = usePeople();
  const colors = Object.fromEntries((people.data ?? []).map((p) => [p.name, p.color]));
  const info = useFaturaInfo(fatura);
  const summary = useFaturaSummary(fatura);
  const list = useTransactions({ fatura, status, person, q: query });
  const suggestions = useRuleSuggestions(fatura);

  const update = useUpdateTransaction({ onError: notifyError });
  const setSaved = useSetSaved({ onError: notifyError });
  const remove = useDeleteTransaction({ onError: notifyError });
  const applyRules = useApplyRules({
    onSuccess: (n) => notify(n ? `${plural(n, 'compra reclassificada', 'compras reclassificadas')}.` : 'Nenhuma compra pendente para reclassificar.'),
    onError: notifyError,
  });

  const toggleSaved = (t: Transaction) => {
    const saved = !t.saved;
    update.mutate({ id: t.id, patch: { saved } });
    if (saved) {
      const mine = t.shares.filter((x) => x.person === 'Eu').reduce((a, x) => a + x.cents, 0);
      notify(`${brl(mine)} guardado${mine < t.amountCents ? ' (sua parte)' : ''}.`, { action: { label: 'Desfazer', run: () => update.mutate({ id: t.id, patch: { saved: false } }) } });
    }
  };

  if (error) return <EmptyState title="Não foi possível carregar">{(error as Error).message}</EmptyState>;
  if (isLoading) return <EmptyState title="Carregando…" />;
  if (!faturas.length) {
    return (
      <EmptyState title="Nenhuma fatura ainda">
        Importe o CSV da fatura do Nubank para começar. No computador, você também pode arrastar o arquivo para esta janela.
      </EmptyState>
    );
  }

  const items = list.data ?? [];
  // só entra a SUA parte; a dos outros chega à caixinha quando pagarem (em Pessoas)
  const total = selectionTotal(items, selectedIds);
  const saveSelected = () => {
    const { ids, cents } = total;
    setSaved.mutate(
      { ids, saved: true },
      {
        onSuccess: () => {
          stopSelecting();
          notify(`${brl(cents)} guardados na caixinha.`, {
            action: {
              label: 'Desfazer',
              run: () => setSaved.mutate({ ids, saved: false }, { onSuccess: () => startSelecting(ids) }),
            },
          });
        },
      },
    );
  };
  const topSuggestion = suggestions.data?.[0];

  return (
    <>
      <FaturaHeader
        faturas={faturas.map((f) => f.fatura)}
        fatura={fatura}
        dueDate={info.data?.dueDate ?? null}
        onFaturaChange={setFatura}
        q={q}
        onQChange={setQ}
      />

      {summary.data && <CaixinhaSummary summary={summary.data} colors={colors} />}

      {topSuggestion && (
        <RuleSuggestionBanner
          suggestion={topSuggestion}
          color={colors[topSuggestion.person] ?? '#888'}
          busy={applyRules.isPending}
          onApply={() => applyRules.mutate({ fatura, ruleId: topSuggestion.ruleId })}
        />
      )}

      <TransactionFilters
        status={status}
        onStatus={setStatus}
        counts={{ pending: summary.data?.pendingCount ?? 0, saved: summary.data?.savedCount ?? 0 }}
        people={people.data ?? []}
        person={person}
        onPerson={setPerson}
        selecting={selecting}
        selectedCount={total.count}
        onStartSelecting={() => startSelecting()}
        onStopSelecting={stopSelecting}
        onSelectAll={() => startSelecting(items.filter(canSelect).map((t) => t.id))}
      />

      {list.error ? (
        <EmptyState title="Não foi possível carregar as compras">{(list.error as Error).message}</EmptyState>
      ) : list.isLoading ? (
        <EmptyState title="Carregando…" />
      ) : items.length === 0 ? (
        status === 'pending' && !person && !q ? (
          <EmptyState title="Tudo guardado">Nenhuma compra pendente nesta fatura.</EmptyState>
        ) : (
          <EmptyState title="Nada encontrado">Ajuste a busca ou os filtros.</EmptyState>
        )
      ) : (
        <TransactionList
          items={items}
          colors={colors}
          renderPerson={(t) => (
            <ShareField
              amountCents={t.amountCents}
              shares={t.shares.map(({ person, cents }) => ({ person, cents }))}
              paid={Object.fromEntries(t.shares.filter((x) => x.person !== 'Eu').map((x) => [x.person, x.paidCents]))}
              onChange={(shares) => update.mutate({ id: t.id, patch: { shares } })}
            />
          )}
          onPatch={(t, patch) => update.mutate({ id: t.id, patch })}
          onToggleSaved={toggleSaved}
          onDelete={(t) => remove.mutate(t.id)}
          selecting={selecting}
          selected={selectedIds}
          onSelect={toggleSelected}
          onLongPress={(t) => startSelecting([t.id])}
        />
      )}

      {selecting && <SelectionBar total={total} busy={setSaved.isPending} onClear={() => startSelecting()} onSave={saveSelected} />}
    </>
  );
}
