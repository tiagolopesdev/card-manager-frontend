'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { brl, parseBRL } from '@/utils/format';

/** "Outro valor": um pagamento que não fecha com as partes; abate das mais antigas primeiro. */
export function PaymentForm({
  suggestedCents,
  busy,
  onSubmit,
  onCancel,
}: {
  suggestedCents: number;
  busy: boolean;
  onSubmit: (data: { amountCents: number; note: string; date: string }) => void;
  onCancel: () => void;
}) {
  const today = new Date().toLocaleDateString('sv-SE');
  const [amount, setAmount] = useState(suggestedCents ? brl(suggestedCents).replace(/^R\$\s?/, '') : '');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');

  return (
    <Box
      component="form"
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.75, p: 2, borderRadius: '14px', bgcolor: '#fff' }}
      onSubmit={(e) => {
        e.preventDefault();
        const cents = parseBRL(amount);
        if (!Number.isFinite(cents) || cents <= 0) return setError('Informe um valor maior que zero.');
        setError('');
        onSubmit({ amountCents: cents, note: note.trim(), date });
      }}
    >
      <Typography variant="body2" color="text.secondary">Abate das partes mais antigas primeiro. A última pode ficar parcial.</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, '& > *': { flex: '1 1 160px' } }}>
        <TextField
          label="Quanto recebeu"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
          error={!!error}
          helperText={error || undefined}
          slotProps={{
            htmlInput: { inputMode: 'decimal' },
            input: { startAdornment: <InputAdornment position="start">R$</InputAdornment>, sx: { fontSize: 20, fontWeight: 800 } },
            formHelperText: { role: 'alert' },
          }}
        />
        <TextField label="Quando" type="date" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ htmlInput: { max: today }, inputLabel: { shrink: true } }} />
      </Box>
      <TextField label="Observação (opcional)" value={note} placeholder="Pix, dinheiro…" onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 120 } }} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
        <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Registrando…' : 'Registrar e guardar'}</Button>
        <Button onClick={onCancel}>Cancelar</Button>
      </Box>
    </Box>
  );
}
