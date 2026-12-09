'use client';

import CheckRounded from '@mui/icons-material/CheckRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Popover from '@mui/material/Popover';
import { useTheme } from '@mui/material/styles';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { JSX, useMemo, useState } from 'react';
import { Dot, PersonAvatar } from '@/components/ui/avatar';
import { ME } from '@/config/constants';
import { brl, normalizeText, parseBRL } from '@/utils/format';
import type { Person } from '../types';
import { InlinePopper, listboxSx } from './inline-popper';
import { pickerTriggerSx } from './person-picker';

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

const chipSx = { height: 34, fontSize: 13, bgcolor: '#fff', border: 1.5, borderColor: 'brand.line2', '&:hover': { bgcolor: '#fff', borderColor: 'primary.main' } };
const addChipSx = { ...chipSx, borderStyle: 'dashed', borderColor: '#9FB2A8' };

enum TypeActionsTabs {
  who = 'who',
  split = 'split'
}

/**
 * "De quem" de uma compra: uma pessoa (a um clique), metade com alguém, ou
 * "Dividir valor" com quanto é de cada pessoa. Só define as partes: o que
 * cada pessoa já pagou fica registrado nos pagamentos, não aqui.
 * No computador abre num Popover; no celular, numa folha (Drawer) embaixo.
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
  const mobile = useMediaQuery(useTheme().breakpoints.down('md'));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = !!anchor;
  const [tab, setTab] = useState<TypeActionsTabs>(TypeActionsTabs.who);
  const colorOf = (n: string) => people.find((p) => p.name === n)?.color ?? '#9aa8a1';
  const active = shares.filter((x) => x.cents > 0);
  const isSplitNow = active.length > 1;

  const openPanel = (el: HTMLElement) => {
    setTab(isSplitNow ? TypeActionsTabs.split : TypeActionsTabs.who);
    setAnchor(el);
  };
  const close = () => setAnchor(null);

  const label = isSplitNow ? active.map((x) => who(x.person)).join(' + ') : (active[0]?.person ?? ME);
  const half = active.length === 2 && active.some((x) => x.person === ME) && Math.abs(active[0].cents - active[1].cents) <= 1;
  const pillLabel = half ? `½ ${active.find((x) => x.person !== ME)!.person}` : label;
  const dialogLabel = `${ariaLabel}: ${brl(amountCents)}`;

  const tabs: Record<keyof typeof TypeActionsTabs, JSX.Element> = {
    who: <WhoTab
      people={people}
      amountCents={amountCents}
      current={active}
      paid={paid}
      mobile={mobile}
      onPick={(next) => {
        onChange(next);
        close();
      }}
      onCreate={onCreate}
    />,
    split: <SplitTab
      people={people}
      amountCents={amountCents}
      initial={active.length ? active : [{ person: ME, cents: amountCents }]}
      paid={paid}
      mobile={mobile}
      onCreate={onCreate}
      onCancel={close}
      onSave={(next) => {
        onChange(next);
        close();
      }}
    />,
  };

  const content = (
    <>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="fullWidth"
        aria-label="Como definir"
        slotProps={{ indicator: { sx: { display: 'none' } } }}
        sx={{
          p: 0.75, minHeight: 0, bgcolor: 'brand.surface',
          '& .MuiTabs-list': { gap: 0.5 },
          '& .MuiTab-root': { minHeight: 40, borderRadius: '10px', color: 'text.primary' },
          '& .MuiTab-root.Mui-selected': { bgcolor: 'primary.main', color: '#fff' },
        }}
      >
        <Tab value={TypeActionsTabs.who} label="De uma pessoa" />
        <Tab value={TypeActionsTabs.split} label="Dividir valor" />
      </Tabs>
      {tabs[tab as keyof typeof TypeActionsTabs]}
    </>
  );

  return (
    <>
      <ButtonBase
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${isSplitNow ? active.map((x) => `${who(x.person)} ${brl(x.cents)}`).join(', ') : pillLabel}`}
        onClick={(e) => (open ? close() : openPanel(e.currentTarget))}
        sx={{ ...pickerTriggerSx('pill', open), maxWidth: 240, font: 'inherit', fontSize: 14, color: 'text.primary', '&.Mui-focusVisible': { outline: '3px solid #00a86b', outlineOffset: 2 } }}
      >
        <Box component="span" aria-hidden="true" sx={{ display: 'inline-flex' }}>
          {(active.length ? active : [{ person: ME, cents: 0 }]).slice(0, 4).map((x, i) => (
            <Box key={x.person} component="span" sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: colorOf(x.person), boxShadow: '0 0 0 2px #fff', ml: i ? '-3px' : 0 }} />
          ))}
        </Box>
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{pillLabel}</Box>
        <ExpandMoreRounded sx={{ fontSize: 18, flex: 'none' }} />
      </ButtonBase>

      {mobile ? (
        <Drawer
          anchor="bottom"
          open={open}
          onClose={close}
          slotProps={{
            paper: {
              role: 'dialog',
              'aria-label': dialogLabel,
              sx: { borderRadius: '22px 22px 0 0', maxHeight: '88dvh', pb: 'env(safe-area-inset-bottom)' },
            } as never,
          }}
        >
          {content}
        </Drawer>
      ) : (
        <Popover
          open={open}
          anchorEl={anchor}
          onClose={close}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{
            paper: {
              role: 'dialog',
              'aria-label': dialogLabel,
              sx: { mt: 0.75, width: 440, maxWidth: 'calc(100vw - 32px)', border: 1.5, borderColor: 'primary.main', boxShadow: '0 16px 40px rgba(16, 36, 27, 0.18)' },
            } as never,
          }}
        >
          {content}
        </Popover>
      )}
    </>
  );
}

type Opt = { key: string; label: string; color: string; shares?: SharePart[]; create?: { name: string; half: boolean } };

/** Aba "De uma pessoa": busca, metade com alguém e cadastro rápido. */
function WhoTab({
  people,
  amountCents,
  current,
  paid,
  mobile,
  onPick,
  onCreate,
}: {
  people: Person[];
  amountCents: number;
  current: SharePart[];
  paid: Record<string, number>;
  mobile: boolean;
  onPick: (shares: SharePart[]) => void;
  onCreate: (name: string) => Promise<unknown>;
}) {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const typed = query.trim().replace(/\|/g, '').slice(0, 30);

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
  const problem = (o: Opt) => (o.shares ? blocked(o.shares) : undefined);

  async function choose(o: Opt | null) {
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

  return (
    <Box sx={{ p: 1 }}>
      <Autocomplete<Opt, false, false, false>
        open
        disablePortal
        autoHighlight
        forcePopupIcon={false}
        options={options}
        value={options.find((o) => same(o.shares)) ?? null}
        inputValue={query}
        onInputChange={(_, v, reason) => reason !== 'reset' && setQuery(v)}
        filterOptions={(o) => o}
        getOptionKey={(o) => o.key}
        getOptionLabel={(o) => o.label}
        getOptionDisabled={(o) => !!problem(o)}
        isOptionEqualToValue={(a, b) => a.key === b.key}
        onChange={(_, o, reason) => reason === 'selectOption' && choose(o)}
        disabled={busy}
        noOptionsText="Ninguém encontrado"
        slots={{ popper: InlinePopper as never }}
        slotProps={{
          paper: { elevation: 0, sx: { boxShadow: 'none', borderRadius: '0px', m: 0 } },
          listbox: { 'aria-label': 'Pessoas', sx: listboxSx(mobile ? '50dvh' : 280) } as never,
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            autoFocus={!mobile}
            size="small"
            placeholder="Buscar ou adicionar pessoa"
            slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps?.htmlInput, maxLength: 30, 'aria-label': 'Buscar ou adicionar pessoa' } }}
            sx={{ mb: 0.5 }}
          />
        )}
        renderOption={({ key, ...props }, o, { selected }) => {
          const p = problem(o);
          return (
            <Box
              component="li"
              key={key}
              {...props}
              title={p ? `${p[0]} já pagou ${brl(p[1])} desta compra` : undefined}
              sx={{ fontWeight: o.create || selected ? 600 : 400, color: o.create ? 'brand.emInk' : 'text.primary' }}
            >
              {!o.create && <Dot color={o.color} />}
              {o.label}
              {selected && <CheckRounded sx={{ ml: 'auto', fontSize: 18, color: 'brand.emInk' }} />}
            </Box>
          );
        }}
      />
    </Box>
  );
}

/** Aba "Dividir valor": quanto é de cada pessoa, em reais. */
function SplitTab({
  people,
  amountCents,
  initial,
  paid,
  mobile,
  onCreate,
  onSave,
  onCancel,
}: {
  people: Person[];
  amountCents: number;
  initial: SharePart[];
  paid: Record<string, number>;
  mobile: boolean;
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
    <Box sx={{ px: 2.25, pt: 2, pb: 2.25, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Typography variant="body2" sx={{ color: 'brand.ink2' }}>Valor da compra</Typography>
        <Typography component="b" sx={{ fontSize: 22, fontWeight: 800 }}>{brl(amountCents)}</Typography>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Chip
          clickable
          sx={chipSx}
          label="Meio a meio"
          onClick={() => setAll(equal(amountCents, [ME, others[0] ?? people.find((p) => p.name !== ME)?.name ?? ME].filter((v, i, a) => a.indexOf(v) === i)))}
        />
        <Chip clickable sx={chipSx} label="Partes iguais entre todos" onClick={() => setAll(equal(amountCents, rows.map((r) => r.person)))} />
        <Chip
          clickable
          sx={chipSx}
          label="O resto fica comigo"
          onClick={() => {
            const rest = parsed.filter((p) => p.person !== ME).reduce((a, p) => a + (Number.isFinite(p.cents) ? p.cents : 0), 0);
            const next = rows.some((r) => r.person === ME) ? rows : [{ person: ME, raw: '0,00' }, ...rows];
            setRows(next.map((r) => (r.person === ME ? { ...r, raw: centsText(Math.max(0, amountCents - rest)) } : r)));
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {rows.map((r, i) => {
          const p = parsed[i];
          const paidHere = paid[r.person] ?? 0;
          const bad = !ok && (!Number.isFinite(p.cents) || diff !== 0 || paidHere > p.cents);
          const removable = rows.length > 1 && paidHere === 0;
          return (
            <Box key={r.person} sx={{ display: 'grid', gridTemplateColumns: { xs: '32px minmax(0, 1fr) 128px 32px', md: '28px minmax(0, 1fr) 150px 36px' }, alignItems: 'center', gap: 1.25 }}>
              <PersonAvatar name={r.person} color={colorOf(r.person)} size={mobile ? 32 : 28} />
              <Box sx={{ display: 'flex', flexDirection: 'column', fontWeight: 600, minWidth: 0 }}>
                {who(r.person)}
                {paidHere > 0 && <Typography component="small" variant="caption" color="text.secondary" sx={{ fontSize: 12 }}>já pagou {brl(paidHere)}</Typography>}
              </Box>
              <TextField
                value={r.raw}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, raw: e.target.value } : x)))}
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': { minHeight: { xs: 48, md: 42 }, ...(bad ? { '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E8B4C3' } } : {}) },
                  '& input': { textAlign: 'right', fontSize: 17, fontWeight: 700 },
                }}
                slotProps={{
                  htmlInput: { inputMode: 'decimal', 'aria-label': `Parte de ${who(r.person)} em reais` },
                  input: { startAdornment: <InputAdornment position="start"><Typography variant="body2" color="text.secondary">R$</Typography></InputAdornment> },
                }}
              />
              <IconButton
                size="small"
                aria-label={`Tirar ${who(r.person)} da divisão`}
                disabled={!removable}
                sx={{ visibility: removable ? 'visible' : 'hidden', color: 'text.secondary' }}
                onClick={() => setRows(rows.filter((_, j) => j !== i))}
              >
                <CloseRounded fontSize="small" />
              </IconButton>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {addable.map((p) => (
          <Chip
            key={p.name}
            clickable
            sx={addChipSx}
            icon={<Box sx={{ pl: 0.75, display: 'flex' }}><Dot color={p.color} size={8} /></Box>}
            label={`+ ${who(p.name)}`}
            onClick={() => setRows([...rows, { person: p.name, raw: '0,00' }])}
          />
        ))}
        {newName === null && <Chip clickable sx={addChipSx} label="+ Outra pessoa" onClick={() => setNewName('')} />}
      </Box>
      {newName !== null && (
        <Box
          component="form"
          sx={{ display: 'flex', gap: 1 }}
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
          <TextField
            autoFocus
            size="small"
            placeholder="Nome"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 30, 'aria-label': 'Nome da pessoa' } }}
            sx={{ flex: 1 }}
          />
          <Button type="submit" variant="contained" size="small" disabled={busy}>Incluir</Button>
          <Button size="small" onClick={() => setNewName(null)}>Cancelar</Button>
        </Box>
      )}

      <Box
        role="status"
        sx={{
          display: 'flex', justifyContent: 'space-between', gap: 1.25, px: 1.5, py: 1.25, borderRadius: '10px', fontSize: 14, fontWeight: 600,
          bgcolor: status.ok ? 'success.light' : 'brand.pendingBg', color: status.ok ? 'success.dark' : 'brand.pendingInk',
        }}
      >
        <span>{status.text}</span>
        <span>{status.value}</span>
      </Box>
      <Typography variant="caption" color="text.secondary">
        Dividir não guarda nada. A parte de cada pessoa fica a receber até você registrar o pagamento dela em Pessoas.
      </Typography>
      <Box
        sx={{
          display: 'flex', gap: 1,
          // no celular os botões ficam presos no rodapé da folha
          ...(mobile ? { position: 'sticky', bottom: 0, bgcolor: '#fff', pt: 1.25, pb: 'calc(10px + env(safe-area-inset-bottom))', mb: -2.25 } : {}),
        }}
      >
        <Button variant="contained" sx={{ flex: 1 }} disabled={!ok} onClick={() => onSave(parsed.filter((p) => p.cents > 0 || p.person === ME))}>
          Salvar divisão
        </Button>
        <Button variant="outlined" onClick={onCancel}>Cancelar</Button>
      </Box>
    </Box>
  );
}
