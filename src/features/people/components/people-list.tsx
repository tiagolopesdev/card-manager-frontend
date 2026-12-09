'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import LinearProgress from '@mui/material/LinearProgress';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { PersonAvatar } from '@/components/ui/avatar';
import { ME } from '@/config/constants';
import { brl } from '@/utils/format';
import type { PersonBalance } from '../types';

/** Lista de pessoas com o saldo na fatura; a selecionada abre o extrato. */
export function PeopleList({
  balances,
  selected,
  onSelect,
  onAdd,
}: {
  balances: PersonBalance[];
  selected: string;
  onSelect: (name: string) => void;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  // as outras pessoas primeiro, "Eu" por último
  const ordered = [...balances.filter((b) => b.name !== ME), ...balances.filter((b) => b.name === ME)];

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {ordered.map((b) => {
          const pct = b.totalCents ? Math.round((b.paidCents / b.totalCents) * 100) : 0;
          const on = selected === b.name;
          return (
            <ButtonBase
              key={b.name}
              aria-current={on}
              onClick={() => onSelect(b.name)}
              sx={{
                display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr) auto', alignItems: 'center', gap: 1.75, width: '100%',
                px: 1.75, py: 1.5, borderRadius: '14px', border: 1.5, textAlign: 'left', font: 'inherit',
                borderColor: on ? b.color : 'divider', bgcolor: on ? `color-mix(in srgb, ${b.color} 6%, #fff)` : '#fff',
                '&:hover': { borderColor: on ? b.color : 'brand.line2' },
                '&.Mui-focusVisible': { outline: '3px solid #00a86b', outlineOffset: 2 },
              }}
            >
              <PersonAvatar name={b.name} color={b.color} size={44} />
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                <Typography sx={{ fontWeight: 600 }}>{b.name === ME ? 'Você' : b.name}</Typography>
                <LinearProgress
                  aria-hidden="true"
                  variant="determinate"
                  value={pct}
                  sx={{ bgcolor: `color-mix(in srgb, ${b.color} 18%, #fff)`, '& .MuiLinearProgress-bar': { bgcolor: b.color, borderRadius: '0px' } }}
                />
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'end' }}>
                <Typography component="b" sx={{ fontSize: 17, fontWeight: 800, whiteSpace: 'nowrap' }}>{brl(b.owedCents)}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                  {b.name === ME ? 'falta guardar' : b.owedCents ? 'a receber' : 'em dia'}
                </Typography>
              </Box>
            </ButtonBase>
          );
        })}
      </Box>
      {adding ? (
        <Box
          component="form"
          sx={{ display: 'flex', gap: 1 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await onAdd(name.trim())
              .then(() => {
                setName('');
                setAdding(false);
              })
              .catch(() => {});
          }}
        >
          <TextField
            autoFocus
            value={name}
            placeholder="Nome, por exemplo: Ana Paula"
            onChange={(e) => setName(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 30, 'aria-label': 'Nome' } }}
            sx={{ flex: 1, '& input': { py: 1.1 } }}
          />
          <Button type="submit" variant="contained" size="small">Adicionar</Button>
          <Button size="small" onClick={() => setAdding(false)}>Cancelar</Button>
        </Box>
      ) : (
        <Button variant="outlined" onClick={() => setAdding(true)} sx={{ alignSelf: 'start', borderStyle: 'dashed', '&:hover': { borderStyle: 'dashed' } }}>
          + Adicionar pessoa
        </Button>
      )}
    </>
  );
}
