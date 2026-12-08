'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { brl } from '@/utils/format';
import { CATEGORY_NAMES } from '../lib/categories';
import { hasMyShare, isSettled, isSplit, myShareCents } from '../lib/shares';
import { splitInstallment } from '../lib/title';
import type { Transaction, TransactionPatch } from '../types';
import s from './transaction-row.module.css';

const SWIPE = 80; // px para confirmar o gesto

const ME = 'Eu';

function shareChip(person: string, cents: number, paidCents: number, saved: boolean) {
  const who = person === ME ? 'Você' : person;
  if (person === ME) return { text: `${who} ${brl(cents)}${saved ? ', guardado' : ''}`, done: saved };
  const status = paidCents >= cents ? 'pago' : paidCents > 0 ? `pagou ${brl(paidCents)}` : 'a receber';
  return { text: `${who} ${brl(cents)}, ${status}`, done: paidCents >= cents };
}

export function TransactionRow({
  t,
  colors,
  personSlot,
  onPatch,
  onToggleSaved,
  onDelete,
}: {
  t: Transaction;
  colors: Record<string, string>;
  personSlot: ReactNode;
  onPatch: (p: TransactionPatch) => void;
  onToggleSaved: () => void;
  onDelete: () => void;
}) {
  const { base, current, total } = splitInstallment(t.title);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // nota sendo editada
  const note = draft ?? t.note;
  const [armed, setArmed] = useState(false);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; y: number; dx: number; active: boolean } | null>(null);

  useEffect(() => {
    if (!armed) return;
    const x = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(x);
  }, [armed]);

  if (t.kind === 'credit') {
    return (
      <div className={s.wrap}>
        <div className={`${s.row} ${s.credit}`}>
          <span className={s.stamp} style={{ border: 0, background: 'none' }} aria-hidden="true">—</span>
          <div className={s.main}><span className={s.title}>{base}</span><span className={s.meta}>Crédito ou pagamento, fora dos totais</span></div>
          <span className={s.value}>{brl(t.amountCents)}</span>
        </div>
      </div>
    );
  }

  // deslizar para a esquerda (toque) marca/desmarca como guardado
  const mine = hasMyShare(t.shares);
  const settled = isSettled(t.amountCents, t.shares, t.saved);
  const split = isSplit(t.shares);
  const showShares = t.shares.some((x) => x.person !== ME && x.cents > 0);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || !mine) return;
    drag.current = { x: e.clientX, y: e.clientY, dx: 0, active: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(my) > 10) return void (drag.current = null); // rolagem vertical
      if (mx < -8) d.active = true;
      else return;
    }
    d.dx = Math.max(-140, Math.min(0, mx));
    setDx(d.dx);
  };
  const onPointerUp = () => {
    // lê a distância da ref: o estado pode não ter sido atualizado ainda
    if (drag.current?.active && drag.current.dx <= -SWIPE) onToggleSaved();
    drag.current = null;
    setDx(0);
  };

  const others = t.shares.filter((x) => x.person !== ME).map((x) => x.person).join(' e ');
  return (
    <div className={s.wrap}>
      {/* o fundo verde do gesto cobre só a linha, nunca o painel de detalhes */}
      <div className={s.swipe}>
        <div className={`${s.reveal} ${t.saved ? s.undo : ''}`} aria-hidden="true" hidden={!mine}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path d="m4 9.5 3.2 3L14 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {t.saved ? 'Desmarcar' : 'Guardar'}
        </div>
        <div
          className={`${s.row} ${settled ? s.saved : ''} ${dx ? s.dragging : ''}`}
          style={dx ? { transform: `translateX(${dx}px)` } : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {mine ? (
            <button
              type="button"
              className={s.stamp}
              aria-pressed={t.saved}
              aria-label={
                t.saved
                  ? `${split ? 'Sua parte de ' : ''}${base}: guardado. Desmarcar`
                  : `Guardar ${split ? `sua parte de ${base} (${brl(myShareCents(t.shares))})` : base} na caixinha`
              }
              onClick={onToggleSaved}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m4 9.5 3.2 3L14 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ) : (
            <span
              className={`${s.stamp} ${s.theirs}`}
              role="img"
              aria-label={settled ? `${base}: ${others} já pagou` : `${base}: a receber de ${others}`}
              style={{ ['--c' as string]: colors[t.shares[0]?.person] ?? '#9aa8a1' }}
              data-done={settled}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="m4 9.5 3.2 3L14 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          )}
          <div className={s.main}>
            <span className={s.title}>{base}</span>
            <span className={s.meta}>
              {current && <span>Parcela {current} de {total},</span>}
              <label>
                <span className="sr-only">Categoria</span>
                <select className={s.cat} value={t.category} onChange={(e) => onPatch({ category: e.target.value })}>
                  {CATEGORY_NAMES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              {t.note && !open && <span>, {t.note}</span>}
            </span>
            {showShares && (
              <span className={s.shares}>
                {t.shares.filter((x) => x.cents > 0).map((x) => {
                  const c = shareChip(x.person, x.cents, x.paidCents, t.saved);
                  return (
                    <span key={x.person} className={s.share} data-done={c.done} style={{ ['--c' as string]: colors[x.person] ?? '#9aa8a1' }}>
                      {c.text}
                    </span>
                  );
                })}
              </span>
            )}
          </div>
          <div className={s.who}>{personSlot}</div>
          <span className={s.value}>
            {brl(t.amountCents)}
            {split && mine && <small>sua parte {brl(myShareCents(t.shares))}</small>}
          </span>
          <button type="button" className={s.more} aria-expanded={open} aria-label={`Mais opções de ${base}`} onClick={() => setOpen((v) => !v)}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="4" cy="9" r="1.6" fill="currentColor" /><circle cx="9" cy="9" r="1.6" fill="currentColor" /><circle cx="14" cy="9" r="1.6" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
      {open && (
        <div className={`${s.details} ${settled ? s.saved : ''}`}>
          <label className="sr-only" htmlFor={`note-${t.id}`}>Nota</label>
          <input
            id={`note-${t.id}`}
            className={s.note}
            value={note}
            maxLength={200}
            placeholder="Nota, por exemplo: vai pagar dia 10"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft !== null && draft !== t.note) onPatch({ note: draft });
              setDraft(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
          <Button variant="danger" size="small" onClick={() => (armed ? onDelete() : setArmed(true))}>
            {armed ? 'Confirmar exclusão' : 'Excluir compra'}
          </Button>
        </div>
      )}
    </div>
  );
}
