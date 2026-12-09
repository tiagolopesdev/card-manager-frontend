'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { PersonAvatar } from '@/components/ui/avatar';
import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { brl, dayMonth, faturaMonth, plural } from '@/utils/format';
import { useStatement } from '../api/get-statement';
import { useAddPayment, useDeletePayment } from '../api/payments';
import { useRemovePerson } from '../api/remove-person';
import type { ItemStatus } from '../types';
import { PaymentForm } from './payment-form';
import { PersonCard, Stat } from './person-card';

const STATUS: Record<ItemStatus, { label: string; bg: string; color: string }> = {
  paid: { label: 'Paga, na caixinha', bg: 'success.light', color: 'success.dark' },
  partial: { label: 'Parcial', bg: 'brand.partialBg', color: 'brand.partialInk' },
  pending: { label: 'A receber', bg: 'brand.pendingBg', color: 'brand.pendingInk' },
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
    <PersonCard color={c} label={name}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
        <PersonAvatar name={name} color={c} size={56} />
        <Box>
          <Typography variant="h2" sx={{ fontSize: 28 }}>{name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {plural(data.items.length, 'compra', 'compras')} em {faturaMonth(fatura)}
            {splits ? `, ${splits} dividida${splits === 1 ? '' : 's'} com você` : ''}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 2 }}>
        <Stat label={data.owedCents ? `${name} ainda deve` : 'Situação'} value={data.owedCents ? brl(data.owedCents) : 'Em dia'} color={c} big />
        <Stat label={`Parte dela em ${faturaMonth(fatura)}`} value={brl(data.totalCents)} />
        <Stat label="Já pagou" value={brl(data.paidCents)} />
      </Box>

      {data.totalCents > 0 && (
        <CaixinhaBar
          height={14}
          label={`Pago ${brl(data.paidCents)} de ${brl(data.totalCents)}`}
          segments={[{ label: name, color: c, doneCents: data.paidCents, leftCents: data.owedCents }]}
        />
      )}
      {data.creditCents > 0 && <Typography variant="body2" color="text.secondary">Pagou {brl(data.creditCents)} a mais que as partes desta fatura.</Typography>}

      <Box>
        <Typography variant="h3" sx={{ mb: 1 }}>Partes de {name} em {faturaMonth(fatura)}</Typography>
        {open.length > 0 && <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }}>Marque as partes que {name} pagou.</Typography>}
        {data.items.length === 0 && <Typography variant="body2" color="text.secondary">Nenhuma compra de {name} nesta fatura.</Typography>}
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
          const st = STATUS[i.status];
          return (
            <Box
              component="label"
              key={i.transactionId}
              sx={{
                display: 'grid', alignItems: 'center', gap: 1.75, py: 1.25, cursor: canPick ? 'pointer' : 'default',
                gridTemplateColumns: { xs: '24px minmax(0, 1fr) auto', md: '28px minmax(0, 1fr) auto auto' },
                borderTop: 1, borderColor: `color-mix(in srgb, ${c} 20%, #fff)`,
              }}
            >
              <Checkbox
                checked={canPick ? selected.has(i.transactionId) : true}
                disabled={!canPick}
                onChange={() => toggle(i.transactionId)}
                slotProps={{ input: { 'aria-label': canPick ? `Marcar como paga: ${base}, ${brl(i.shareCents - i.paidCents)}` : `${base}: já paga` } }}
                sx={{ p: 0 }}
              />
              <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 600, color: canPick ? 'text.primary' : 'text.secondary' }}>{base}</Typography>
                <Typography variant="caption" color="text.secondary">{dayMonth(i.date)}, {detail}</Typography>
              </Box>
              <Chip size="small" label={st.label} sx={{ display: { xs: 'none', md: 'inline-flex' }, fontWeight: 600, fontSize: 13, bgcolor: st.bg, color: st.color }} />
              <Typography sx={{ fontWeight: 800, minWidth: 88, textAlign: 'right', whiteSpace: 'nowrap' }}>{brl(i.shareCents)}</Typography>
            </Box>
          );
        })}
      </Box>

      {open.length > 0 && !freeForm && (
        <Paper variant="outlined" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, p: 2, borderRadius: '14px', border: 1.5, borderColor: 'primary.main' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5, color: 'brand.ink2', fontSize: 15 }}>
            <span>{selectedItems.length ? plural(selectedItems.length, 'parte marcada', 'partes marcadas') : 'Nenhuma parte marcada'}</span>
            <Typography component="b" sx={{ fontSize: 28, fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}>{brl(selectedCents)}</Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {selectedCents
              ? `${brl(selectedCents)} entram na caixinha como parte de ${name}, e o "Falta guardar" da fatura cai no mesmo valor.`
              : 'O valor das partes marcadas entra na caixinha.'}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
            <Button
              variant="contained"
              disabled={!selectedCents || addPayment.isPending}
              onClick={() => addPayment.mutate({ person, fatura, transactionIds: selectedItems.map((i) => i.transactionId) })}
            >
              {addPayment.isPending ? 'Registrando…' : selectedCents ? `Registrar ${brl(selectedCents)} e guardar` : 'Registrar pagamento'}
            </Button>
            <Button variant="outlined" onClick={() => setFreeForm(true)}>Outro valor</Button>
            {open.length > 1 && <Button onClick={() => setSelected(new Set(open.map((i) => i.transactionId)))}>Marcar todas</Button>}
          </Box>
        </Paper>
      )}

      {freeForm && (
        <PaymentForm
          suggestedCents={data.owedCents}
          busy={addPayment.isPending}
          onCancel={() => setFreeForm(false)}
          onSubmit={(d) => addPayment.mutate({ person, fatura, ...d })}
        />
      )}

      <Box>
        <Typography variant="h3" sx={{ mb: 1 }}>Pagamentos recebidos</Typography>
        {data.payments.length === 0 && <Typography variant="body2" color="text.secondary">Nenhum pagamento registrado nesta fatura.</Typography>}
        <Box sx={{ display: 'grid', gap: 1 }}>
          {data.payments.map((p) => (
            <Box key={p.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, px: 1.75, py: 1.25, borderRadius: '12px', bgcolor: '#fff' }}>
              <span>
                {dayMonth(p.date)}
                {p.note ? `, ${p.note}` : ''}
                <Box component="span" sx={{ color: 'text.secondary', fontSize: 14 }}>, {plural(p.allocations.length, 'parte quitada', 'partes quitadas')}</Box>
              </span>
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box component="b" sx={{ color: 'brand.emInk', whiteSpace: 'nowrap' }}>+ {brl(p.amountCents)}</Box>
                <Button size="small" aria-label={`Apagar pagamento de ${brl(p.amountCents)}`} disabled={delPayment.isPending} onClick={() => delPayment.mutate(p.id)}>
                  Apagar
                </Button>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box>
        <Button color="error" variant="outlined" size="small" disabled={remove.isPending} onClick={() => (armed ? remove.mutate(person) : setArmed(true))}>
          {armed ? `Confirmar: remover ${person}` : `Remover ${person}`}
        </Button>
      </Box>
    </PersonCard>
  );
}
