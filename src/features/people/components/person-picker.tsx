'use client';

import CheckRounded from '@mui/icons-material/CheckRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Popover, { type PopoverActions } from '@mui/material/Popover';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { Dot } from '@/components/ui/avatar';
import { ME } from '@/config/constants';
import { normalizeText } from '@/utils/format';
import type { Person } from '../types';
import { InlinePopper, listboxSx } from './inline-popper';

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

/** Aparência do gatilho: "pill" (na linha da compra) ou "field" (em formulário). */
export function pickerTriggerSx(variant: 'pill' | 'field', open: boolean) {
  return variant === 'pill'
    ? {
        display: 'inline-flex', alignItems: 'center', gap: 1, minHeight: 36, pl: 1.25, pr: 1.5, maxWidth: 220,
        borderRadius: 999, border: 1.5, borderColor: open ? 'primary.main' : 'brand.line2', bgcolor: '#fff',
        fontSize: 14, whiteSpace: 'nowrap', '&:hover': { borderColor: 'primary.main' },
      }
    : {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, width: '100%', minHeight: 44, px: 1.5,
        borderRadius: '10px', border: 1.5, borderColor: open ? 'primary.main' : 'brand.line2', bgcolor: '#fff', fontSize: 16,
        '&:hover': { borderColor: 'primary.main' },
      };
}

/**
 * "De quem": um Autocomplete do MUI dentro de um Popover. Filtra pessoas e
 * a opção "½ (metade)"; se o nome digitado não existir, oferece "+ Adicionar",
 * que cadastra e já escolhe.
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
  // o elemento que abriu o Popover (estado, não ref: o React só lê refs fora da renderização)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = !!anchor;
  const [query, setQuery] = useState('');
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

  // a lista muda de tamanho enquanto se digita: reposiciona para caber na tela
  const popover = useRef<PopoverActions>(null);
  useEffect(() => {
    if (open) popover.current?.updatePosition();
  }, [open, options.length]);

  const current = options.find((o) => !o.isNew && same(o.value, value)) ?? null;

  function openWith(e: SyntheticEvent<HTMLElement>, initialQuery = '') {
    setQuery(initialQuery);
    setAnchor(e.currentTarget);
  }
  function close() {
    setAnchor(null);
    setQuery('');
  }

  async function choose(o: Option | null) {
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
    <>
      <ButtonBase
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${labelOf(value)}`}
        onClick={(e) => (open ? close() : openWith(e))}
        onKeyDown={(e) => {
          if (open) return;
          if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            openWith(e, e.key);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openWith(e);
          }
        }}
        sx={{ ...pickerTriggerSx(variant, open), font: 'inherit', fontSize: variant === 'pill' ? 14 : 16, color: 'text.primary', '&.Mui-focusVisible': { outline: '3px solid #00a86b', outlineOffset: 2 } }}
      >
        {variant === 'pill' && <Dot color={colorOf(value.person)} />}
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{labelOf(value)}</Box>
        <ExpandMoreRounded sx={{ fontSize: 18, flex: 'none' }} />
      </ButtonBase>

      <Popover
        action={popover}
        open={open}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: align === 'left' ? 'left' : 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: align === 'left' ? 'left' : 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 0.5, p: 0.75, borderRadius: '12px', border: 1.5, borderColor: 'primary.main',
              width: Math.max(250, anchor?.offsetWidth ?? 0), boxShadow: '0 12px 32px rgba(16, 36, 27, 0.16)',
            },
          },
        }}
      >
        <Autocomplete<Option, false, false, false>
          open
          disablePortal
          autoHighlight
          forcePopupIcon={false}
          options={options}
          value={current}
          inputValue={query}
          onInputChange={(_, v, reason) => reason !== 'reset' && setQuery(v)}
          filterOptions={(o) => o} // a lista já vem filtrada (com "+ Adicionar")
          getOptionKey={(o) => o.key}
          getOptionLabel={(o) => o.label}
          isOptionEqualToValue={(a, b) => a.key === b.key}
          onChange={(_, o, reason) => reason === 'selectOption' && choose(o)}
          onClose={(_, reason) => reason === 'escape' && close()}
          disabled={busy}
          noOptionsText="Ninguém encontrado"
          slots={{ popper: InlinePopper as never }}
          slotProps={{
            paper: { elevation: 0, sx: { boxShadow: 'none', borderRadius: '0px', m: 0 } },
            listbox: { sx: listboxSx(260) } as never,
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              size="small"
              placeholder="Buscar ou adicionar pessoa"
              slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps?.htmlInput, maxLength: 30, 'aria-label': 'Buscar ou adicionar pessoa' } }}
              sx={{ mb: 0.5 }}
            />
          )}
          renderOption={({ key, ...props }, o, { selected }) => (
            <Box component="li" key={key} {...props} sx={{ fontWeight: o.isNew || selected ? 600 : 400, color: o.isNew ? 'brand.emInk' : 'text.primary' }}>
              {!o.isNew && <Dot color={o.color} />}
              {o.label}
              {selected && <CheckRounded sx={{ ml: 'auto', fontSize: 18, color: 'brand.emInk' }} />}
            </Box>
          )}
        />
        {busy && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mx: 1.25, my: 0.5 }}>Adicionando…</Typography>}
      </Popover>
    </>
  );
}
