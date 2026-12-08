'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Dot } from '@/components/ui/avatar';
import { ME } from '@/config/constants';
import { normalizeText } from '@/utils/format';
import type { Person } from '../types';
import s from './person-picker.module.css';

export interface PersonValue {
  person: string;
  half: boolean;
}

interface Option {
  key: string;
  label: string;
  value: PersonValue;
  color: string;
  isNew?: boolean;
}

const same = (a: PersonValue, b: PersonValue) => a.person === b.person && a.half === b.half;
const labelOf = (v: PersonValue) => (v.person !== ME && v.half ? `½ ${v.person}` : v.person);

/**
 * Combobox "De quem": filtra pessoas e a opção "½ (metade)"; se o nome
 * digitado não existir, oferece "+ Adicionar", que cadastra e já escolhe.
 */
export function PersonPicker({
  people,
  value,
  onChange,
  onCreate,
  ariaLabel = 'De quem',
  variant = 'pill',
  align = 'right',
}: {
  people: Person[];
  value: PersonValue;
  onChange: (v: PersonValue) => void;
  onCreate: (name: string) => Promise<unknown>;
  ariaLabel?: string;
  variant?: 'pill' | 'field';
  align?: 'left' | 'right';
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);

  const typed = query.trim().replace(/\|/g, '').slice(0, 30);
  const colorOf = (name: string) => people.find((p) => p.name === name)?.color ?? '#9aa8a1';

  const options = useMemo<Option[]>(() => {
    const q = normalizeText(typed);
    const base: Option[] = people.flatMap((p) =>
      p.name === ME
        ? [{ key: ME, label: ME, value: { person: ME, half: false }, color: p.color }]
        : [
            { key: p.name, label: p.name, value: { person: p.name, half: false }, color: p.color },
            { key: `½|${p.name}`, label: `½ ${p.name} (metade)`, value: { person: p.name, half: true }, color: p.color },
          ],
    );
    const list = q ? base.filter((o) => normalizeText(o.label).includes(q)) : base;
    const exists = people.some((p) => normalizeText(p.name) === q);
    if (typed && !exists) {
      list.push(
        { key: 'new', label: `+ Adicionar "${typed}"`, value: { person: typed, half: false }, color: 'transparent', isNew: true },
        { key: 'new½', label: `+ Adicionar "${typed}" (metade)`, value: { person: typed, half: true }, color: 'transparent', isNew: true },
      );
    }
    return list;
  }, [people, typed]);

  /** Abre já destacando a opção atual (ou a primeira, se começou digitando). */
  function openWith(initialQuery = '') {
    setQuery(initialQuery);
    const i = initialQuery ? -1 : options.findIndex((o) => !o.isNew && same(o.value, value));
    setActive(Math.max(0, i));
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && close(false);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-o${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open, id]);

  function close(focus = true) {
    setOpen(false);
    setQuery('');
    if (focus) trigger.current?.focus();
  }

  async function choose(o?: Option) {
    if (!o || busy) return;
    if (o.isNew) {
      setBusy(true);
      try {
        await onCreate(o.value.person);
      } catch {
        setBusy(false);
        return; // o erro já foi avisado; mantém aberto
      }
      setBusy(false);
    }
    if (!same(o.value, value)) onChange(o.value);
    close();
  }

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
        className={variant === 'pill' ? s.pill : s.field}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${labelOf(value)}`}
        onClick={() => (open ? close() : openWith())}
        onKeyDown={(e) => {
          if (open) return;
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            openWith(e.key);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openWith();
          }
        }}
      >
        {variant === 'pill' && <Dot color={colorOf(value.person)} />}
        <span className={s.label}>{labelOf(value)}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ flex: 'none' }}><path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>

      {open && (
        <div className={`${s.pop} ${align === 'left' ? s.left : ''}`}>
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={options[active] ? `${id}-o${active}` : undefined}
            aria-autocomplete="list"
            aria-label="Buscar ou adicionar pessoa"
            placeholder="Buscar ou adicionar pessoa"
            value={query}
            maxLength={30}
            disabled={busy}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, options.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                choose(options[active]);
              }
            }}
          />
          <ul id={`${id}-list`} role="listbox" aria-label={ariaLabel}>
            {options.map((o, i) => (
              <li
                key={o.key}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={i === active}
                className={o.isNew ? s.new : !o.isNew && same(o.value, value) ? s.current : undefined}
                onPointerEnter={() => setActive(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
              >
                {!o.isNew && <Dot color={o.color} />}
                {o.label}
              </li>
            ))}
            {options.length === 0 && <li className={s.none}>Ninguém encontrado</li>}
          </ul>
          {busy && <p className={s.hint}>Adicionando…</p>}
        </div>
      )}
    </div>
  );
}
