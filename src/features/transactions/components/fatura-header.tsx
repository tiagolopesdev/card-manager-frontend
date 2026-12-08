'use client';

import { capitalize, faturaLong, faturaMonth } from '@/utils/format';
import s from './fatura-header.module.css';

export function FaturaHeader({
  faturas,
  fatura,
  dueDate,
  onFaturaChange,
  q,
  onQChange,
}: {
  faturas: string[];
  fatura: string;
  dueDate: string | null;
  onFaturaChange: (f: string) => void;
  q: string;
  onQChange: (q: string) => void;
}) {
  const due = dueDate ? `, vence em ${dueDate.slice(8, 10)}/${dueDate.slice(5, 7)}` : '';
  return (
    <header className={s.head}>
      <div>
        <label className={s.pick}>
          <span className="sr-only">Escolher fatura</span>
          <select value={fatura} onChange={(e) => onFaturaChange(e.target.value)}>
            {faturas.map((f) => (
              <option key={f} value={f}>
                {capitalize(faturaLong(f))}
                {f === fatura ? due : ''}
              </option>
            ))}
          </select>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </label>
        <h1 className={s.title}>Fatura de {faturaMonth(fatura)}</h1>
      </div>
      <label className={s.search}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <span className="sr-only">Buscar estabelecimento</span>
        <input type="search" placeholder="Buscar estabelecimento" value={q} onChange={(e) => onQChange(e.target.value)} />
      </label>
    </header>
  );
}
