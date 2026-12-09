'use client';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { Segmented } from '@/components/ui/segmented';
import { brl, capitalize, faturaMonth, faturaShort } from '@/utils/format';
import { useHistory } from '../api/get-history';
import type { History } from '../types';

const gapX = 'clamp(8px, 2.5vw, 32px)';

function Section({ label, title, children }: { label: string; title?: ReactNode; children: ReactNode }) {
  return (
    <Box component="section" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
      {title && <Typography variant="h2" sx={{ fontSize: 18 }}>{title}</Typography>}
      {children}
    </Box>
  );
}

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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 3, md: 4 }, p: { xs: 2, md: 0 } }}>
      <Box component="header" sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 2 }}>
        <Box>
          <Typography variant="h1" sx={{ fontSize: 'clamp(28px, 3.6vw, 40px)', maxWidth: '24ch' }}>{headlineText(data.headline)}</Typography>
          <Typography sx={{ mt: 1, color: 'brand.ink2', maxWidth: '70ch' }}>{leadText(data.headline)}</Typography>
        </Box>
        <Segmented label="Período" value={months} onChange={setMonths} options={[{ value: 6, label: '6 meses' }, { value: 12, label: '12 meses' }]} />
      </Box>

      <Section label="Total por fatura">
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1.25 }}>
          <Typography variant="h2" sx={{ fontSize: 18 }}>Total por fatura, dividido por pessoa</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 14, color: 'brand.ink2' }}>
            {active.map((p) => (
              <Box component="span" key={p.name} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                <Box component="span" sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: p.color }} />
                {p.name === 'Eu' ? 'Você' : p.name}
              </Box>
            ))}
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: cols, gap: gapX, alignItems: 'end', height: { xs: 200, md: 320 }, borderBottom: 2, borderColor: 'primary.main', px: 0.5 }}>
          {data.months.map((m, i) => {
            const on = i === (sel ?? data.months.length - 1);
            return (
              <ButtonBase
                key={m.fatura}
                aria-pressed={on}
                aria-label={`${capitalize(faturaMonth(m.fatura))}: ${brl(m.totalCents)}`}
                onClick={() => setSel(i)}
                sx={{
                  height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'end', alignItems: 'stretch', gap: 0.75,
                  '&:hover .stack': { opacity: 1 }, '&.Mui-focusVisible': { outline: '3px solid #00a86b', outlineOffset: 2 },
                }}
              >
                <Typography component="span" sx={{ display: { xs: 'none', md: 'block' }, fontSize: 13, textAlign: 'center', whiteSpace: 'nowrap', color: on ? 'text.primary' : 'brand.ink2', fontWeight: on ? 800 : 400 }}>
                  {brl(m.totalCents)}
                </Typography>
                <Box
                  component="span"
                  className="stack"
                  sx={{ display: 'flex', flexDirection: 'column-reverse', gap: '2px', borderRadius: '6px 6px 0 0', overflow: 'hidden', opacity: on ? 1 : 0.5, transition: 'opacity .15s' }}
                  style={{ height: `${Math.round((m.totalCents / max) * 86)}%` }}
                >
                  {m.byPerson.filter((b) => b.cents > 0).map((b) => (
                    <Box component="span" key={b.person} style={{ flex: `${b.cents} 0 0`, background: colors[b.person] }} />
                  ))}
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: cols, gap: gapX, px: 0.5, textAlign: 'center', fontSize: 14 }}>
          {data.months.map((m) => (
            <Box component="span" key={m.fatura} sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box component="b" sx={{ fontWeight: 600 }}>{faturaShort(m.fatura)}</Box>
              <Box component="small" sx={{ display: { xs: 'none', md: 'block' }, color: 'text.secondary', fontSize: 12, whiteSpace: 'nowrap' }}>
                {m.totalCents ? `${Math.round((m.savedCents / m.totalCents) * 100)}% guardado` : '—'}
              </Box>
            </Box>
          ))}
        </Box>
        <Typography aria-live="polite" sx={{ fontSize: 15, color: 'brand.ink2' }}>
          {capitalize(faturaMonth(selected.fatura))}: {brl(selected.totalCents)}.{' '}
          {selected.byPerson.filter((b) => b.cents > 0).map((b) => `${b.person === 'Eu' ? 'Você' : b.person} ${brl(b.cents)}`).join(', ')}.
        </Typography>
      </Section>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '32px 48px', '& > *': { flex: '1 1 340px' } }}>
        <Section label="Categorias" title={`Para onde foi ${lastMonth}`}>
          {data.categories.map((c) => (
            <Box key={c.name} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: '112px minmax(0, 1fr) 104px' }, gap: 1.5, alignItems: 'center', fontSize: 15 }}>
              <span>{c.name}</span>
              <LinearProgress
                aria-hidden="true"
                variant="determinate"
                value={Math.round((c.cents / catMax) * 100)}
                sx={{ order: { xs: 3, md: 0 }, gridColumn: { xs: '1 / -1', md: 'auto' }, height: { xs: 10, md: 14 }, borderRadius: '7px', bgcolor: 'brand.surface', '& .MuiLinearProgress-bar': { bgcolor: 'secondary.main', borderRadius: '7px' } }}
              />
              <Box component="span" sx={{ textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>{brl(c.cents)}</Box>
            </Box>
          ))}
          <Typography variant="caption" color="text.secondary">Categorias sugeridas pelo nome do estabelecimento. Corrija qualquer uma na fatura.</Typography>
        </Section>

        <Section label="Parcelas futuras" title="Já comprometido com parcelas">
          {data.forecast.length === 0 ? (
            <Typography variant="caption" color="text.secondary">Nenhuma parcela em aberto depois de {lastMonth}.</Typography>
          ) : (
            <>
              <Typography sx={{ fontSize: 15, color: 'brand.ink2' }}>
                {capitalize(faturaMonth(data.forecast[0].fatura))} já começa com {brl(data.forecast[0].cents)} em parcelas, antes de qualquer compra nova.
              </Typography>
              <Box
                role="img"
                aria-label={data.forecast.map((f) => `${faturaMonth(f.fatura)} ${brl(f.cents)}`).join(', ')}
                sx={{ display: 'grid', gridTemplateColumns: `repeat(${data.forecast.length}, minmax(0, 1fr))`, gap: 1, alignItems: 'end', height: 150, borderBottom: 2, borderColor: 'primary.main' }}
              >
                {data.forecast.map((f) => (
                  <Box key={f.fatura} component="span" className="hatch" sx={{ borderRadius: '6px 6px 0 0' }} style={{ height: `${Math.round((f.cents / fcMax) * 100)}%`, ['--c' as string]: '#10241B' }} />
                ))}
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${data.forecast.length}, minmax(0, 1fr))`, gap: 1, fontSize: 12, textAlign: 'center' }}>
                {data.forecast.map((f) => (
                  <span key={f.fatura}>
                    <Box component="b" sx={{ fontSize: 13, display: 'block' }}>{faturaShort(f.fatura)}</Box>
                    {brl(f.cents).replace('R$', '').trim()}
                  </span>
                ))}
              </Box>
            </>
          )}
        </Section>
      </Box>

      <Section label="Onde mais se gastou" title={`Onde mais se gastou em ${lastMonth}`}>
        <Box>
          {data.top.map((t) => (
            <Box key={t.name} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto auto', gap: 2, alignItems: 'center', py: 1.25, borderTop: 1, borderColor: 'divider' }}>
              <Typography noWrap sx={{ fontWeight: 600 }}>{t.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {t.installments ? `${t.installments === 1 ? 'parcela' : `${t.installments} parcelas`}` : t.count > 1 ? `${t.count} compras` : '1 compra'}
              </Typography>
              <Box component="span" sx={{ textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap', minWidth: 96 }}>{brl(t.cents)}</Box>
            </Box>
          ))}
        </Box>
      </Section>
    </Box>
  );
}
