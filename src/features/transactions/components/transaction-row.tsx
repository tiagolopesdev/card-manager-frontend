'use client';

import CheckRounded from '@mui/icons-material/CheckRounded';
import MoreHoriz from '@mui/icons-material/MoreHoriz';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { brl } from '@/utils/format';
import { CATEGORY_NAMES } from '../lib/categories';
import { canSelect } from '../lib/selection';
import { hasMyShare, isSettled, isSplit, myShareCents } from '../lib/shares';
import { splitInstallment } from '../lib/title';
import type { Transaction, TransactionPatch } from '../types';

const SWIPE = 80; // px para confirmar o gesto
const ME = 'Eu';

function shareChip(person: string, cents: number, paidCents: number, saved: boolean) {
  const who = person === ME ? 'Você' : person;
  if (person === ME) return { text: `${who} ${brl(cents)}${saved ? ', guardado' : ''}`, done: saved };
  const status = paidCents >= cents ? 'pago' : paidCents > 0 ? `pagou ${brl(paidCents)}` : 'a receber';
  return { text: `${who} ${brl(cents)}, ${status}`, done: paidCents >= cents };
}

/** Área da linha: computador numa linha só; celular em duas. */
const rowGrid = {
  display: 'grid',
  alignItems: 'center',
  gridTemplateColumns: { xs: '40px minmax(0, 1fr) auto', md: '44px minmax(0, 1fr) auto auto 40px' },
  gridTemplateAreas: { xs: '"stamp main value" ". who more"', md: '"stamp main who value more"' },
  gap: { xs: '6px 12px', md: '4px 16px' },
  px: { xs: 2, md: 0.5 },
  py: 1.25,
} as const;

export function TransactionRow({
  t,
  colors,
  personSlot,
  onPatch,
  onToggleSaved,
  onDelete,
  selecting = false,
  selected = false,
  onSelect,
  onLongPress,
}: {
  t: Transaction;
  colors: Record<string, string>;
  personSlot: ReactNode;
  onPatch: (p: TransactionPatch) => void;
  onToggleSaved: () => void;
  onDelete: () => void;
  /** modo seleção: o círculo de guardar vira um quadrado para somar */
  selecting?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  /** tocar e segurar (celular) entra no modo seleção com esta compra */
  onLongPress?: () => void;
}) {
  const { base, current, total } = splitInstallment(t.title);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null); // nota sendo editada
  const note = draft ?? t.note;
  const [armed, setArmed] = useState(false);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; y: number; dx: number; active: boolean } | null>(null);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressed = useRef(false); // o toque longo já agiu: ignora o clique que vem depois
  useEffect(() => () => {
    if (press.current) clearTimeout(press.current);
  }, []);

  useEffect(() => {
    if (!armed) return;
    const x = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(x);
  }, [armed]);

  if (t.kind === 'credit') {
    return (
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ ...rowGrid, color: 'text.secondary', fontStyle: 'italic' }}>
          <Box aria-hidden="true" sx={{ gridArea: 'stamp', textAlign: 'center' }}>—</Box>
          <Box sx={{ gridArea: 'main', minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 600 }}>{base}</Typography>
            <Typography variant="caption">Crédito ou pagamento, fora dos totais</Typography>
          </Box>
          <Typography sx={{ gridArea: 'value', fontWeight: 800, textAlign: 'right', minWidth: 96, whiteSpace: 'nowrap' }}>{brl(t.amountCents)}</Typography>
        </Box>
      </Box>
    );
  }

  const mine = hasMyShare(t.shares);
  const settled = isSettled(t.amountCents, t.shares, t.saved);
  const split = isSplit(t.shares);
  const showShares = t.shares.some((x) => x.person !== ME && x.cents > 0);
  const others = t.shares.filter((x) => x.person !== ME).map((x) => x.person).join(' e ');
  const rowBg = settled ? 'brand.surface2' : '#fff';

  const selectable = canSelect(t);
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current);
    press.current = null;
  };

  // deslizar para a esquerda (toque) marca/desmarca a sua parte como guardada;
  // tocar e segurar entra no modo seleção
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || selecting) return;
    if (selectable && onLongPress) {
      pressed.current = false;
      press.current = setTimeout(() => {
        press.current = null;
        pressed.current = true;
        drag.current = null;
        setDx(0);
        onLongPress();
      }, 500);
    }
    if (mine) drag.current = { x: e.clientX, y: e.clientY, dx: 0, active: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (Math.abs(mx) > 8 || Math.abs(my) > 8) cancelPress();
    if (!d.active) {
      if (Math.abs(my) > 10) return void (drag.current = null); // rolagem vertical
      if (mx < -8) d.active = true;
      else return;
    }
    d.dx = Math.max(-140, Math.min(0, mx));
    setDx(d.dx);
  };
  const onPointerUp = () => {
    cancelPress();
    // lê a distância da ref: o estado pode não ter sido atualizado ainda
    if (drag.current?.active && drag.current.dx <= -SWIPE) onToggleSaved();
    drag.current = null;
    setDx(0);
  };

  const stampSx = {
    gridArea: 'stamp', width: 40, height: 40, borderRadius: '50%', p: 0, border: 1.5,
    display: 'grid', placeItems: 'center',
  } as const;

  return (
    <Box
      sx={{ position: 'relative', borderBottom: 1, borderColor: 'divider' }}
    >
      {/* o fundo verde do gesto cobre só a linha, nunca o painel de detalhes */}
      <Box sx={{ position: 'relative', overflowX: 'clip' }}>
        {mine && (
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1, pr: 2.75,
              bgcolor: t.saved ? 'brand.line2' : 'secondary.main', color: t.saved ? 'text.primary' : 'secondary.contrastText', fontWeight: 600,
            }}
          >
            <CheckRounded fontSize="small" />
            {t.saved ? 'Desmarcar' : 'Guardar'}
          </Box>
        )}
        <Box
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => onLongPress && selectable && !selecting && e.preventDefault()}
          onClickCapture={(e) => {
            if (!pressed.current) return;
            pressed.current = false;
            e.stopPropagation();
            e.preventDefault();
          }}
          onClick={(e) => {
            // no modo seleção, clicar em qualquer parte da linha marca/desmarca
            if (!selecting || !selectable) return;
            if ((e.target as HTMLElement).closest('button, a, input, [role="button"], [role="combobox"]')) return;
            onSelect?.();
          }}
          sx={{
            ...rowGrid, position: 'relative', touchAction: 'pan-y', WebkitTouchCallout: 'none',
            bgcolor: selecting && selected ? '#EEF3F0' : rowBg,
            cursor: selecting && selectable ? 'pointer' : 'auto',
            userSelect: selecting ? 'none' : 'auto',
            transition: dx ? 'none' : 'transform .2s ease', transform: dx ? `translateX(${dx}px)` : undefined,
          }}
        >
          {selecting ? (
            <Box sx={{ gridArea: 'stamp', width: 40, height: 40, display: 'grid', placeItems: 'center' }}>
              {selectable ? (
                <IconButton
                  aria-pressed={selected}
                  aria-label={selected ? `Tirar ${base} da seleção` : `Selecionar ${base}, ${brl(myShareCents(t.shares))}`}
                  onClick={onSelect}
                  sx={{ width: 40, height: 40, p: 0 }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 24, height: 24, boxSizing: 'border-box', borderRadius: '7px', display: 'grid', placeItems: 'center',
                      border: 2, borderColor: selected ? 'primary.main' : '#9FB2A8', bgcolor: selected ? 'primary.main' : '#fff', color: selected ? '#fff' : 'transparent',
                    }}
                  >
                    <CheckRounded sx={{ fontSize: 18 }} />
                  </Box>
                </IconButton>
              ) : (
                <Box
                  role="img"
                  aria-label={t.saved ? `${base}: já guardada` : `${base}: só de ${others}, fica fora da soma`}
                  sx={{ width: 24, height: 24, boxSizing: 'border-box', borderRadius: '7px', border: '1.5px dashed #C9D5CF', bgcolor: 'brand.surface2' }}
                />
              )}
            </Box>
          ) : mine ? (
            <IconButton
              aria-pressed={t.saved}
              aria-label={
                t.saved
                  ? `${split ? 'Sua parte de ' : ''}${base}: guardado. Desmarcar`
                  : `Guardar ${split ? `sua parte de ${base} (${brl(myShareCents(t.shares))})` : base} na caixinha`
              }
              onClick={onToggleSaved}
              sx={{
                ...stampSx,
                borderColor: t.saved ? 'secondary.main' : '#B8C7BF',
                bgcolor: t.saved ? 'secondary.main' : '#fff',
                color: t.saved ? '#fff' : '#C9D5CF',
                '&:hover': { bgcolor: t.saved ? 'secondary.main' : '#fff', borderColor: t.saved ? 'secondary.main' : 'primary.main' },
              }}
            >
              <CheckRounded fontSize="small" />
            </IconButton>
          ) : (
            <Box
              role="img"
              aria-label={settled ? `${base}: ${others} já pagou` : `${base}: a receber de ${others}`}
              sx={{
                ...stampSx,
                borderStyle: settled ? 'solid' : 'dashed',
                borderColor: colors[t.shares[0]?.person] ?? '#9aa8a1',
                bgcolor: settled ? (colors[t.shares[0]?.person] ?? '#9aa8a1') : 'transparent',
                color: settled ? '#fff' : 'transparent',
              }}
            >
              <CheckRounded fontSize="small" />
            </Box>
          )}

          <Box sx={{ gridArea: 'main', display: 'flex', flexDirection: 'column', gap: 0.25, minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 600, color: settled || (selecting && !selectable) ? 'text.secondary' : 'text.primary' }}>{base}</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 6px', fontSize: 13, color: 'text.secondary' }}>
              {current && <span>Parcela {current} de {total},</span>}
              <Select
                variant="standard"
                disableUnderline
                value={t.category}
                onChange={(e) => onPatch({ category: e.target.value })}
                inputProps={{ 'aria-label': 'Categoria' }}
                IconComponent={() => null}
                sx={{
                  fontSize: 13, color: 'text.secondary',
                  '& .MuiSelect-select': { p: '0 2px !important', minHeight: 'auto', textDecoration: 'underline dotted', textUnderlineOffset: 3 },
                  '&:hover': { color: 'text.primary' },
                }}
              >
                {CATEGORY_NAMES.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </Select>
              {t.note && !open && <span>, {t.note}</span>}
            </Box>
            {showShares && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>
                {t.shares.filter((x) => x.cents > 0).map((x) => {
                  const c = shareChip(x.person, x.cents, x.paidCents, t.saved);
                  const color = colors[x.person] ?? '#9aa8a1';
                  return (
                    <Chip
                      key={x.person}
                      size="small"
                      label={c.text}
                      icon={<Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, ml: '8px !important' }} />}
                      sx={{
                        height: 24, fontSize: 13,
                        bgcolor: c.done ? 'success.light' : `color-mix(in srgb, ${color} 9%, #fff)`,
                        color: c.done ? 'success.dark' : 'text.primary',
                      }}
                    />
                  );
                })}
              </Box>
            )}
          </Box>

          <Box sx={{ gridArea: 'who', justifySelf: 'start' }}>{personSlot}</Box>

          <Box sx={{ gridArea: 'value', textAlign: 'right', minWidth: 96 }}>
            <Typography component="span" sx={{ display: 'block', fontWeight: 800, fontSize: 17, whiteSpace: 'nowrap' }}>{brl(t.amountCents)}</Typography>
            {split && mine && (
              <Typography component="small" variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: 12 }}>
                sua parte {brl(myShareCents(t.shares))}
              </Typography>
            )}
          </Box>

          {!selecting && (
            <IconButton
              aria-expanded={open}
              aria-label={`Mais opções de ${base}`}
              onClick={() => setOpen((v) => !v)}
              sx={{ gridArea: 'more', justifySelf: 'end', width: { xs: 36, md: 40 }, height: { xs: 36, md: 40 }, color: 'text.secondary', bgcolor: open ? 'brand.surface' : 'transparent' }}
            >
              <MoreHoriz />
            </IconButton>
          )}
        </Box>
      </Box>

      <Collapse in={open && !selecting} unmountOnExit>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25, bgcolor: rowBg, pr: { xs: 2, md: 0.5 }, pb: 1.75, pl: { xs: 8.5, md: 8 } }}>
          <TextField
            size="small"
            value={note}
            placeholder="Nota, por exemplo: vai pagar dia 10"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft !== null && draft !== t.note) onPatch({ note: draft });
              setDraft(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            slotProps={{ htmlInput: { maxLength: 200, 'aria-label': 'Nota' } }}
            sx={{ flex: '1 1 240px', '& .MuiOutlinedInput-root': { minHeight: 40 } }}
          />
          <Button color="error" size="small" onClick={() => (armed ? onDelete() : setArmed(true))}>
            {armed ? 'Confirmar exclusão' : 'Excluir compra'}
          </Button>
          <Button color="error" size="small" onClick={() => (armed ? onDelete() : setArmed(true))}>
            Contabilizar
          </Button>
        </Box>
      </Collapse>
    </Box>
  );
}
