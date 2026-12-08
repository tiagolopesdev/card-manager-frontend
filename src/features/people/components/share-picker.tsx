'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dot } from '@/components/ui/avatar';
import { ME } from '@/config/constants';
import { brl, normalizeText, parseBRL } from '@/utils/format';
import type { Person } from '../types';
import s from './share-picker.module.css';

export interface SharePart {
  person: string;
  cents: number;
}

type Draft = { person: string; raw: string };

const centsText = (c: number) => (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const who = (p: string) => (p === ME ? 'Você' : p);

/** Partes iguais; os centavos que sobram vão para as primeiras pessoas. */
function equal(amountCents: number, people: string[]): SharePart[] {
  const base = Math.floor(amountCents / people.length);
  const extra = amountCents - base * people.length;
  return people.map((person, i) => ({ person, cents: base + (i < extra ? 1 : 0) }));
}

/**
 * "De quem" de uma compra: uma pessoa (a um clique), metade com alguém, ou
 * "Dividir valor" com quanto é de cada pessoa. Só define as partes: o que
 * cada pessoa já pagou fica registrado nos pagamentos, não aqui.
 */
export function SharePicker({
  people,
  amountCents,
  shares,
  paid = {},
  onChange,
  onCreate,
  ariaLabel = 'De quem',
}: {
  people: Person[];
  amountCents: number;
  shares: SharePart[];
  paid?: Record<string, number>; // o que cada pessoa já pagou desta compra
  onChange: (shares: SharePart[]) => void;
  onCreate: (name: string) => Promise<unknown>;
  ariaLabel?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'who' | 'split'>('who');
  const colorOf = (n: string) => people.find((p) => p.name === n)?.color ?? '#9aa8a1';
  const active = shares.filter((x) => x.cents > 0);
  const isSplitNow = active.length > 1;

  function openPanel(initialTab?: 'who' | 'split') {
    setTab(initialTab ?? (isSplitNow ? 'split' : 'who'));
    setOpen(true);
  }
  function close(focus = true) {
    setOpen(false);
    if (focus) trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (window.matchMedia('(max-width: 760px)').matches) return; // no celular, o fundo escuro fecha
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const label = isSplitNow ? active.map((x) => who(x.person)).join(' + ') : (active[0]?.person ?? ME);
  const half = active.length === 2 && active.some((x) => x.person === ME) && Math.abs(active[0].cents - active[1].cents) <= 1;
  const pillLabel = half ? `½ ${active.find((x) => x.person !== ME)!.person}` : label;

  return (
    <div
      className={s.root}
      ref={root}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={s.pill}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${isSplitNow ? active.map((x) => `${who(x.person)} ${brl(x.cents)}`).join(', ') : pillLabel}`}
        onClick={() => (open ? close() : openPanel())}
      >
        <span className={s.dots} aria-hidden="true">
          {(active.length ? active : [{ person: ME, cents: 0 }]).slice(0, 4).map((x) => <span key={x.person} style={{ background: colorOf(x.person) }} />)}
        </span>
        <span className={s.label}>{pillLabel}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ flex: 'none' }}><path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>

      {open && (
        <>
          <div className={s.backdrop} aria-hidden="true" onClick={() => close()} />
          <div className={s.pop} role="dialog" aria-label={`${ariaLabel}: ${brl(amountCents)}`}>
            <div className={s.tabs} role="tablist">
              <button type="button" role="tab" id={`${id}-t1`} aria-selected={tab === 'who'} className={s.tab} onClick={() => setTab('who')}>De uma pessoa</button>
              <button type="button" role="tab" id={`${id}-t2`} aria-selected={tab === 'split'} className={s.tab} onClick={() => setTab('split')}>Dividir valor</button>
            </div>
            {tab === 'who' ? (
              <WhoTab
                people={people}
                amountCents={amountCents}
                current={active}
                paid={paid}
                onPick={(next) => {
                  onChange(next);
                  close();
                }}
                onCreate={onCreate}
              />
            ) : (
              <SplitTab
                people={people}
                amountCents={amountCents}
                initial={active.length ? active : [{ person: ME, cents: amountCents }]}
                paid={paid}
                onCreate={onCreate}
                onCancel={() => close()}
                onSave={(next) => {
                  onChange(next);
                  close();
                }}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Aba "De uma pessoa": busca, metade com alguém e cadastro rápido. */
function WhoTab({
  people,
  amountCents,
  current,
  paid,
  onPick,
  onCreate,
}: {
  people: Person[];
  amountCents: number;
  current: SharePart[];
  paid: Record<string, number>;
  onPick: (shares: SharePart[]) => void;
  onCreate: (name: string) => Promise<unknown>;
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const typed = query.trim().replace(/\|/g, '').slice(0, 30);

  type Opt = { key: string; label: string; color: string; shares?: SharePart[]; create?: { name: string; half: boolean } };
  const options = useMemo<Opt[]>(() => {
    const q = normalizeText(typed);
    const list: Opt[] = people.flatMap((p) =>
      p.name === ME
        ? [{ key: ME, label: 'Eu', color: p.color, shares: [{ person: ME, cents: amountCents }] }]
        : [
            { key: p.name, label: p.name, color: p.color, shares: [{ person: p.name, cents: amountCents }] },
            { key: `½${p.name}`, label: `½ ${p.name} (metade com você)`, color: p.color, shares: equal(amountCents, [ME, p.name]) },
          ],
    );
    const filtered = q ? list.filter((o) => normalizeText(o.label).includes(q)) : list;
    if (typed && !people.some((p) => normalizeText(p.name) === q) && q !== 'eu') {
      filtered.push(
        { key: 'new', label: `+ Adicionar "${typed}"`, color: 'transparent', create: { name: typed, half: false } },
        { key: 'new½', label: `+ Adicionar "${typed}" (metade com você)`, color: 'transparent', create: { name: typed, half: true } },
      );
    }
    return filtered;
  }, [people, typed, amountCents]);

  const same = (a?: SharePart[]) =>
    !!a && a.length === current.length && a.every((x) => current.some((c) => c.person === x.person && c.cents === x.cents));

  // quem já pagou parte desta compra não pode sair dela por aqui
  const blocked = (next: SharePart[]) => Object.entries(paid).find(([p, c]) => c > 0 && (next.find((x) => x.person === p)?.cents ?? 0) < c);

  async function choose(o?: Opt) {
    if (!o || busy) return;
    let next = o.shares;
    if (o.create) {
      setBusy(true);
      try {
        await onCreate(o.create.name);
      } catch {
        setBusy(false);
        return;
      }
      setBusy(false);
      next = o.create.half ? equal(amountCents, [ME, o.create.name]) : [{ person: o.create.name, cents: amountCents }];
    }
    if (next && !blocked(next)) onPick(next);
  }

  const problem = (o: Opt) => (o.shares ? blocked(o.shares) : undefined);
  return (
    <div className={s.who}>
      <input
        autoFocus
        className={s.search}
        role="combobox"
        aria-expanded="true"
        aria-controls={`${id}-list`}
        aria-activedescendant={options[activeIdx] ? `${id}-o${activeIdx}` : undefined}
        aria-label="Buscar ou adicionar pessoa"
        placeholder="Buscar ou adicionar pessoa"
        value={query}
        maxLength={30}
        disabled={busy}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIdx(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((a) => Math.min(a + 1, options.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            choose(options[activeIdx]);
          }
        }}
      />
      <ul id={`${id}-list`} role="listbox" aria-label="Pessoas" className={s.list}>
        {options.map((o, i) => {
          const p = problem(o);
          return (
            <li
              key={o.key}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === activeIdx}
              aria-disabled={!!p}
              title={p ? `${p[0]} já pagou ${brl(p[1])} desta compra` : undefined}
              className={o.create ? s.new : same(o.shares) ? s.current : undefined}
              style={p ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
              onPointerEnter={() => setActiveIdx(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
            >
              {!o.create && <Dot color={o.color} />}
              {o.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Aba "Dividir valor": quanto é de cada pessoa, em reais. */
function SplitTab({
  people,
  amountCents,
  initial,
  paid,
  onCreate,
  onSave,
  onCancel,
}: {
  people: Person[];
  amountCents: number;
  initial: SharePart[];
  paid: Record<string, number>;
  onCreate: (name: string) => Promise<unknown>;
  onSave: (shares: SharePart[]) => void;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState<Draft[]>(() => {
    const base = initial.map((x) => ({ person: x.person, raw: centsText(x.cents) }));
    // começando de uma pessoa só, já sugere meio a meio com a próxima
    if (base.length === 1) {
      const other = people.find((p) => p.name !== base[0].person && p.name !== ME)?.name ?? people.find((p) => p.name !== base[0].person)?.name;
      if (other) {
        const pair = base[0].person === ME ? [ME, other] : [ME, base[0].person];
        return equal(amountCents, pair).map((x) => ({ person: x.person, raw: centsText(x.cents) }));
      }
    }
    return base;
  });
  const [newName, setNewName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const colorOf = (n: string) => people.find((p) => p.name === n)?.color ?? '#9aa8a1';
  const parsed = rows.map((r) => ({ person: r.person, cents: parseBRL(r.raw || '0') }));
  const invalid = parsed.some((p) => !Number.isFinite(p.cents) || p.cents < 0);
  const sum = invalid ? NaN : parsed.reduce((a, p) => a + p.cents, 0);
  const diff = amountCents - sum;
  const belowPaid = parsed.find((p) => (paid[p.person] ?? 0) > p.cents);
  const ok = !invalid && diff === 0 && !belowPaid && parsed.filter((p) => p.cents > 0).length >= 1;

  const setAll = (next: SharePart[]) => setRows(next.map((x) => ({ person: x.person, raw: centsText(x.cents) })));
  const others = rows.filter((r) => r.person !== ME).map((r) => r.person);
  const addable = people.filter((p) => !rows.some((r) => r.person === p.name));

  let status: { ok: boolean; text: string; value: string };
  if (invalid) status = { ok: false, text: 'Algum valor não está certo', value: '' };
  else if (belowPaid) status = { ok: false, text: `${belowPaid.person} já pagou ${brl(paid[belowPaid.person])}`, value: 'não pode ser menos' };
  else if (diff === 0) status = { ok: true, text: 'Fechou o valor da compra', value: brl(0) };
  else status = { ok: false, text: diff > 0 ? 'Falta distribuir' : 'Passou do valor da compra', value: brl(Math.abs(diff)) };

  return (
    <div className={s.split}>
      <div className={s.total}><span>Valor da compra</span><b>{brl(amountCents)}</b></div>

      <div className={s.chips}>
        <button type="button" className={s.chip} onClick={() => setAll(equal(amountCents, [ME, others[0] ?? people.find((p) => p.name !== ME)?.name ?? ME].filter((v, i, a) => a.indexOf(v) === i)))}>Meio a meio</button>
        <button type="button" className={s.chip} onClick={() => setAll(equal(amountCents, rows.map((r) => r.person)))}>Partes iguais entre todos</button>
        <button
          type="button"
          className={s.chip}
          onClick={() => {
            const rest = parsed.filter((p) => p.person !== ME).reduce((a, p) => a + (Number.isFinite(p.cents) ? p.cents : 0), 0);
            const next = rows.some((r) => r.person === ME) ? rows : [{ person: ME, raw: '0,00' }, ...rows];
            setRows(next.map((r) => (r.person === ME ? { ...r, raw: centsText(Math.max(0, amountCents - rest)) } : r)));
          }}
        >
          O resto fica comigo
        </button>
      </div>

      <div className={s.rows}>
        {rows.map((r, i) => {
          const p = parsed[i];
          const paidHere = paid[r.person] ?? 0;
          return (
            <div key={r.person} className={s.row}>
              <span className={s.avatar} style={{ background: colorOf(r.person) }} aria-hidden="true">{r.person === ME ? 'Eu' : r.person.charAt(0).toUpperCase()}</span>
              <span className={s.name}>
                {who(r.person)}
                {paidHere > 0 && <small>já pagou {brl(paidHere)}</small>}
              </span>
              <label className={s.money} data-bad={!ok && (!Number.isFinite(p.cents) || diff !== 0 || paidHere > p.cents)}>
                <span>R$</span>
                <input
                  inputMode="decimal"
                  aria-label={`Parte de ${who(r.person)} em reais`}
                  value={r.raw}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, raw: e.target.value } : x)))}
                />
              </label>
              <button
                type="button"
                className={s.remove}
                aria-label={`Tirar ${who(r.person)} da divisão`}
                disabled={rows.length <= 1 || paidHere > 0}
                style={{ visibility: rows.length <= 1 || paidHere > 0 ? 'hidden' : 'visible' }}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <div className={s.chips}>
        {addable.map((p) => (
          <button key={p.name} type="button" className={`${s.chip} ${s.add}`} onClick={() => setRows([...rows, { person: p.name, raw: '0,00' }])}>
            <Dot color={p.color} size={8} />+ {who(p.name)}
          </button>
        ))}
        {newName === null && (
          <button type="button" className={`${s.chip} ${s.add}`} onClick={() => setNewName('')}>+ Outra pessoa</button>
        )}
      </div>
      {newName !== null && (
        <form
          className={s.newPerson}
          onSubmit={async (e) => {
            e.preventDefault();
            const name = newName.trim();
            if (!name) return;
            setBusy(true);
            try {
              await onCreate(name);
              if (!rows.some((r) => r.person.toLowerCase() === name.toLowerCase())) setRows([...rows, { person: name, raw: '0,00' }]);
              setNewName(null);
            } catch {
              /* erro já avisado */
            } finally {
              setBusy(false);
            }
          }}
        >
          <input autoFocus aria-label="Nome da pessoa" placeholder="Nome" maxLength={30} value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Button type="submit" size="small" disabled={busy}>Incluir</Button>
          <Button variant="ghost" size="small" onClick={() => setNewName(null)}>Cancelar</Button>
        </form>
      )}

      <div className={s.status} data-ok={status.ok} role="status">
        <span>{status.text}</span>
        <span>{status.value}</span>
      </div>
      <p className={s.hint}>Dividir não guarda nada. A parte de cada pessoa fica a receber até você registrar o pagamento dela em Pessoas.</p>
      <div className={s.actions}>
        <Button disabled={!ok} onClick={() => onSave(parsed.filter((p) => p.cents > 0 || p.person === ME))}>Salvar divisão</Button>
        <Button variant="outline" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}
