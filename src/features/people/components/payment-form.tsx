'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { brl, parseBRL } from '@/utils/format';
import s from './people.module.css';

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
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        const cents = parseBRL(amount);
        if (!Number.isFinite(cents) || cents <= 0) return setError('Informe um valor maior que zero.');
        setError('');
        onSubmit({ amountCents: cents, note: note.trim(), date });
      }}
    >
      <p className={s.muted}>Abate das partes mais antigas primeiro. A última pode ficar parcial.</p>
      <div className={s.formRow}>
        <label>
          Quanto recebeu (R$)
          <input className={s.money} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
        </label>
        <label>
          Quando
          <input type="date" className={s.input} value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <label style={{ display: 'grid', gap: 4, fontSize: 14, fontWeight: 600 }}>
        Observação (opcional)
        <input className={s.input} value={note} maxLength={120} placeholder="Pix, dinheiro…" onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p className={s.err} role="alert">{error}</p>}
      <div className={s.formRow}>
        <Button type="submit" disabled={busy}>{busy ? 'Registrando…' : 'Registrar e guardar'}</Button>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}
