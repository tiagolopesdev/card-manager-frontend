'use client';

import { useEffect, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { brl, dayMonth, faturaMonth, plural } from '@/utils/format';
import { useStatement } from '../api/get-statement';
import { useAddPayment, useDeletePayment } from '../api/payments';
import { useRemovePerson } from '../api/remove-person';
import type { ItemStatus } from '../types';
import { PaymentForm } from './payment-form';
import s from './people.module.css';

const STATUS: Record<ItemStatus, { label: string; cls: string }> = {
  paid: { label: 'Paga, na caixinha', cls: s.paid },
  partial: { label: 'Parcial', cls: s.partial },
  pending: { label: 'A receber', cls: s.pending },
};

const INSTALLMENT = /\s*-\s*Parcela\s*(\d+)\/(\d+)\s*$/i;

/**
 * Extrato de uma pessoa na fatura. Registrar pagamento é separado da
 * divisão: marque as partes que ela pagou; o valor entra na caixinha.
 */
export function PersonStatement({
  person,
  fatura,
  onNotify,
  onError,
  onRemoved,
}: {
  person: string;
  fatura: string;
  onNotify: (text: string, undo?: () => void) => void;
  onError: (e: Error) => void;
  onRemoved: () => void;
}) {
  const { data, isLoading, error } = useStatement(person, fatura);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [freeForm, setFreeForm] = useState(false);
  const [armed, setArmed] = useState(false);
  const delPayment = useDeletePayment({ onError });
  const addPayment = useAddPayment({
    onSuccess: (p) => {
      setSelected(new Set());
      setFreeForm(false);
      onNotify(`Pagamento de ${brl(p.amountCents)} registrado e guardado na caixinha.`, () => delPayment.mutate(p.id));
    },
    onError,
  });
  const remove = useRemovePerson({ onSuccess: onRemoved, onError });

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  if (error) return <EmptyState title="Não foi possível carregar">{(error as Error).message}</EmptyState>;
  if (isLoading || !data) return <EmptyState title="Carregando…" />;

  const c = data.person.color;
  const name = data.person.name;
  const open = data.items.filter((i) => i.status !== 'paid');
  const selectedItems = open.filter((i) => selected.has(i.transactionId));
  const selectedCents = selectedItems.reduce((a, i) => a + (i.shareCents - i.paidCents), 0);
  const splits = data.items.filter((i) => i.split).length;
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  return (
    <section aria-label={name} className={s.card} style={{ ['--c' as string]: c }}>
      <div className={s.cardHead}>
        <div className={s.who}>
          <Avatar name={name} color={c} size={56} />
          <div>
            <h2>{name}</h2>
            <span>
              {plural(data.items.length, 'compra', 'compras')} em {faturaMonth(fatura)}
              {splits ? `, ${splits} dividida${splits === 1 ? '' : 's'} com você` : ''}
            </span>
          </div>
        </div>
      </div>

      <div className={s.stats}>
        <div className={`${s.stat} ${s.owed}`}>
          {data.owedCents ? `${name} ainda deve` : 'Situação'}
          <b>{data.owedCents ? brl(data.owedCents) : 'Em dia'}</b>
        </div>
        <div className={s.stat}>Parte dela em {faturaMonth(fatura)}<b>{brl(data.totalCents)}</b></div>
        <div className={s.stat}>Já pagou<b>{brl(data.paidCents)}</b></div>
      </div>

      {data.totalCents > 0 && (
        <CaixinhaBar
          height={14}
          label={`Pago ${brl(data.paidCents)} de ${brl(data.totalCents)}`}
          segments={[{ label: name, color: c, doneCents: data.paidCents, leftCents: data.owedCents }]}
        />
      )}
      {data.creditCents > 0 && <p className={s.muted}>Pagou {brl(data.creditCents)} a mais que as partes desta fatura.</p>}

      <div className={s.section}>
        <h3>Partes de {name} em {faturaMonth(fatura)}</h3>
        {open.length > 0 && <p className={s.muted} style={{ marginBottom: 6 }}>Marque as partes que {name} pagou.</p>}
        {data.items.length === 0 && <p className={s.muted}>Nenhuma compra de {name} nesta fatura.</p>}
        {data.items.map((i) => {
          const m = i.title.match(INSTALLMENT);
          const base = m ? i.title.slice(0, m.index) : i.title;
          const detail = [
            m ? `parcela ${m[1]} de ${m[2]}` : null,
            i.split ? `dividida: ${brl(i.shareCents)} de ${brl(i.amountCents)}` : 'inteira dela',
            i.status === 'partial' ? `pagou ${brl(i.paidCents)}` : null,
          ]
            .filter(Boolean)
            .join(', ');
          const canPick = i.status !== 'paid';
          return (
            <label key={i.transactionId} className={`${s.buy} ${s.pick}`} data-disabled={!canPick}>
              <input
                type="checkbox"
                className={s.check}
                checked={canPick ? selected.has(i.transactionId) : true}
                disabled={!canPick}
                onChange={() => toggle(i.transactionId)}
                aria-label={canPick ? `Marcar como paga: ${base}, ${brl(i.shareCents - i.paidCents)}` : `${base}: já paga`}
              />
              <span className={s.name}>
                <b>{base}</b>
                <span>{dayMonth(i.date)}, {detail}</span>
              </span>
              <span className={`${s.tag} ${STATUS[i.status].cls}`}>{STATUS[i.status].label}</span>
              <span className={s.val}>{brl(i.shareCents)}</span>
            </label>
          );
        })}
      </div>

      {open.length > 0 && !freeForm && (
        <div className={s.payBox}>
          <div className={s.payTotal}>
            <span>{selectedItems.length ? plural(selectedItems.length, 'parte marcada', 'partes marcadas') : 'Nenhuma parte marcada'}</span>
            <b>{brl(selectedCents)}</b>
          </div>
          <p className={s.muted}>
            {selectedCents
              ? `${brl(selectedCents)} entram na caixinha como parte de ${name}, e o "Falta guardar" da fatura cai no mesmo valor.`
              : 'O valor das partes marcadas entra na caixinha.'}
          </p>
          <div className={s.formRow}>
            <Button
              disabled={!selectedCents || addPayment.isPending}
              onClick={() => addPayment.mutate({ person, fatura, transactionIds: selectedItems.map((i) => i.transactionId) })}
            >
              {addPayment.isPending ? 'Registrando…' : selectedCents ? `Registrar ${brl(selectedCents)} e guardar` : 'Registrar pagamento'}
            </Button>
            <Button variant="outline" onClick={() => setFreeForm(true)}>Outro valor</Button>
            {open.length > 1 && (
              <Button variant="ghost" onClick={() => setSelected(new Set(open.map((i) => i.transactionId)))}>Marcar todas</Button>
            )}
          </div>
        </div>
      )}

      {freeForm && (
        <PaymentForm
          suggestedCents={data.owedCents}
          busy={addPayment.isPending}
          onCancel={() => setFreeForm(false)}
          onSubmit={(d) => addPayment.mutate({ person, fatura, ...d })}
        />
      )}

      <div className={s.section}>
        <h3>Pagamentos recebidos</h3>
        {data.payments.length === 0 && <p className={s.muted}>Nenhum pagamento registrado nesta fatura.</p>}
        <div style={{ display: 'grid', gap: 8 }}>
          {data.payments.map((p) => (
            <div key={p.id} className={s.payment}>
              <span>
                {dayMonth(p.date)}
                {p.note ? `, ${p.note}` : ''}
                <span className={s.muted}>, {plural(p.allocations.length, 'parte quitada', 'partes quitadas')}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <b>+ {brl(p.amountCents)}</b>
                <Button variant="ghost" size="small" aria-label={`Apagar pagamento de ${brl(p.amountCents)}`} disabled={delPayment.isPending} onClick={() => delPayment.mutate(p.id)}>
                  Apagar
                </Button>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Button variant="danger" size="small" disabled={remove.isPending} onClick={() => (armed ? remove.mutate(person) : setArmed(true))}>
          {armed ? `Confirmar: remover ${person}` : `Remover ${person}`}
        </Button>
      </div>
    </section>
  );
}
