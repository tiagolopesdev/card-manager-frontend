'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { Segmented } from '@/components/ui/segmented';
import { brl, capitalize, faturaMonth, faturaShort } from '@/utils/format';
import { useHistory } from '../api/get-history';
import type { History } from '../types';
import s from './history.module.css';

function headlineText(h: NonNullable<History['headline']>) {
  const month = capitalize(faturaMonth(h.fatura));
  if (h.isMax) return `${month} foi a maior fatura dos últimos ${h.monthsCount} meses`;
  if (h.isMin) return `${month} foi a menor fatura dos últimos ${h.monthsCount} meses`;
  if (h.changePct !== null && h.changePct !== 0) {
    return `${month} ficou ${Math.abs(h.changePct)}% ${h.changePct > 0 ? 'acima' : 'abaixo'} de ${faturaMonth(h.previous!.fatura)}`;
  }
  return `${month} ficou igual a ${h.previous ? faturaMonth(h.previous.fatura) : 'antes'}`;
}

function leadText(h: NonNullable<History['headline']>) {
  const parts = [`${brl(h.totalCents)} em compras`];
  if (h.changePct !== null && (h.isMax || h.isMin)) parts[0] += `, ${Math.abs(h.changePct)}% ${h.changePct >= 0 ? 'acima' : 'abaixo'} de ${faturaMonth(h.previous!.fatura)}`;
  let text = parts.join('') + '.';
  if (h.biggestMover && h.biggestMover.toCents >= h.biggestMover.fromCents * 1.25) {
    const who = h.biggestMover.person === 'Eu' ? 'A sua parte' : h.biggestMover.person;
    text += ` ${who} foi de ${brl(h.biggestMover.fromCents)} para ${brl(h.biggestMover.toCents)}.`;
  }
  return text;
}

export function HistoryView() {
  const [months, setMonths] = useState(6);
  const { data, isLoading, error } = useHistory(months);
  // a barra escolhida vale só para o período em que foi escolhida
  const [pick, setPick] = useState<{ months: number; index: number } | null>(null);
  const sel = pick?.months === months ? pick.index : null;
  const setSel = (index: number) => setPick({ months, index });

  if (error) return <EmptyState title="Não foi possível carregar o histórico">{(error as Error).message}</EmptyState>;
  if (isLoading || !data) return <EmptyState title="Carregando…" />;
  if (!data.months.length || !data.headline) {
    return <EmptyState title="Ainda não há histórico">Importe faturas para ver a evolução dos gastos.</EmptyState>;
  }

  const colors = Object.fromEntries(data.people.map((p) => [p.name, p.color]));
  const max = Math.max(...data.months.map((m) => m.totalCents), 1);
  const cols = `repeat(${data.months.length}, minmax(0, 1fr))`;
  const selected = data.months[sel ?? data.months.length - 1];
  const active = data.people.filter((p) => data.months.some((m) => m.byPerson.some((b) => b.person === p.name && b.cents > 0)));
  const catMax = Math.max(...data.categories.map((c) => c.cents), 1);
  const fcMax = Math.max(...data.forecast.map((f) => f.cents), 1);
  const lastMonth = faturaMonth(data.headline.fatura);

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <h1 className={s.title}>{headlineText(data.headline)}</h1>
          <p className={s.lead}>{leadText(data.headline)}</p>
        </div>
        <Segmented label="Período" value={months} onChange={setMonths} options={[{ value: 6, label: '6 meses' }, { value: 12, label: '12 meses' }]} />
      </header>

      <section className={s.section} aria-label="Total por fatura">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
          <h2>Total por fatura, dividido por pessoa</h2>
          <div className={s.legend}>
            {active.map((p) => <span key={p.name}><span className={s.sw} style={{ background: p.color }} />{p.name === 'Eu' ? 'Você' : p.name}</span>)}
          </div>
        </div>
        <div className={s.chart} style={{ gridTemplateColumns: cols }}>
          {data.months.map((m, i) => (
            <button
              key={m.fatura}
              type="button"
              className={s.col}
              aria-pressed={i === (sel ?? data.months.length - 1)}
              aria-label={`${capitalize(faturaMonth(m.fatura))}: ${brl(m.totalCents)}`}
              onClick={() => setSel(i)}
            >
              <span className={s.colTotal}>{brl(m.totalCents)}</span>
              <span className={s.stack} style={{ height: `${Math.round((m.totalCents / max) * 86)}%` }}>
                {m.byPerson.filter((b) => b.cents > 0).map((b) => (
                  <span key={b.person} style={{ flex: `${b.cents} 0 0`, background: colors[b.person] }} />
                ))}
              </span>
            </button>
          ))}
        </div>
        <div className={s.axis} style={{ gridTemplateColumns: cols }}>
          {data.months.map((m) => (
            <span key={m.fatura}>
              <b style={{ fontWeight: 600 }}>{faturaShort(m.fatura)}</b>
              <small>{m.totalCents ? `${Math.round((m.savedCents / m.totalCents) * 100)}% guardado` : '—'}</small>
            </span>
          ))}
        </div>
        <p className={s.detail} aria-live="polite">
          {capitalize(faturaMonth(selected.fatura))}: {brl(selected.totalCents)}.{' '}
          {selected.byPerson.filter((b) => b.cents > 0).map((b) => `${b.person === 'Eu' ? 'Você' : b.person} ${brl(b.cents)}`).join(', ')}.
        </p>
      </section>

      <div className={s.two}>
        <section className={s.section} aria-label="Categorias">
          <h2>Para onde foi {lastMonth}</h2>
          {data.categories.map((c) => (
            <div key={c.name} className={s.cat}>
              <span>{c.name}</span>
              <span className={s.track}><span className={s.fill} style={{ display: 'block', width: `${Math.round((c.cents / catMax) * 100)}%` }} /></span>
              <span className={s.right}>{brl(c.cents)}</span>
            </div>
          ))}
          <p className={s.muted}>Categorias sugeridas pelo nome do estabelecimento. Corrija qualquer uma na fatura.</p>
        </section>

        <section className={s.section} aria-label="Parcelas futuras">
          <h2>Já comprometido com parcelas</h2>
          {data.forecast.length === 0 ? (
            <p className={s.muted}>Nenhuma parcela em aberto depois de {lastMonth}.</p>
          ) : (
            <>
              <p style={{ fontSize: 15, color: 'var(--ink-2)' }}>
                {capitalize(faturaMonth(data.forecast[0].fatura))} já começa com {brl(data.forecast[0].cents)} em parcelas, antes de qualquer compra nova.
              </p>
              <div className={s.fc} style={{ gridTemplateColumns: `repeat(${data.forecast.length}, minmax(0, 1fr))` }} role="img" aria-label={data.forecast.map((f) => `${faturaMonth(f.fatura)} ${brl(f.cents)}`).join(', ')}>
                {data.forecast.map((f) => <span key={f.fatura} className={`${s.fcBar} hatch`} style={{ height: `${Math.round((f.cents / fcMax) * 100)}%` }} />)}
              </div>
              <div className={s.fcAxis} style={{ gridTemplateColumns: `repeat(${data.forecast.length}, minmax(0, 1fr))` }}>
                {data.forecast.map((f) => <span key={f.fatura}><b>{faturaShort(f.fatura)}</b>{brl(f.cents).replace('R$', '').trim()}</span>)}
              </div>
            </>
          )}
        </section>
      </div>

      <section className={s.section} aria-label="Onde mais se gastou">
        <h2>Onde mais se gastou em {lastMonth}</h2>
        <div>
          {data.top.map((t) => (
            <div key={t.name} className={s.top}>
              <b>{t.name}</b>
              <span className={s.muted}>{t.installments ? `${t.installments === 1 ? 'parcela' : `${t.installments} parcelas`}` : t.count > 1 ? `${t.count} compras` : '1 compra'}</span>
              <span className={s.right} style={{ minWidth: 96 }}>{brl(t.cents)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
