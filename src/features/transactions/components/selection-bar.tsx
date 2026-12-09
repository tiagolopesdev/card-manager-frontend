'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { brl } from '@/utils/format';
import type { SelectionTotal } from '../lib/selection';

const countText = (n: number) => (n === 0 ? 'Nenhuma compra selecionada' : n === 1 ? '1 selecionada' : `${n} selecionadas`);
const splitText = (n: number) => (n === 1 ? '1 compra dividida: conta só a sua parte' : `${n} compras divididas: conta só a sua parte`);

/**
 * Total das compras selecionadas e o botão "Guardar R$ X".
 * Computador: barra flutuante embaixo do conteúdo. Celular: painel no lugar da navegação.
 */
export function SelectionBar({
  total,
  busy,
  onClear,
  onSave,
}: {
  total: SelectionTotal;
  busy: boolean;
  onClear: () => void;
  onSave: () => void;
}) {
  const none = total.count === 0;
  return (
    <Paper
      role="region"
      aria-label="Compras selecionadas"
      elevation={0}
      sx={{
        position: 'fixed', zIndex: 1150, bgcolor: 'primary.main', color: '#fff',
        display: 'flex', gap: { xs: 1.5, md: 2.5 },
        flexDirection: { xs: 'column', md: 'row' }, alignItems: { xs: 'stretch', md: 'center' },
        // celular: ocupa o rodapé por cima da barra de navegação
        left: { xs: 0, md: 'calc(248px + (100vw - 248px) / 2)' },
        right: { xs: 0, md: 'auto' },
        bottom: { xs: 0, md: 28 },
        transform: { xs: 'none', md: 'translateX(-50%)' },
        width: { xs: 'auto', md: 'min(820px, calc(100vw - 248px - 48px))' },
        p: { xs: '14px 20px calc(20px + env(safe-area-inset-bottom))', md: '14px 14px 14px 24px' },
        borderRadius: { xs: '20px 20px 0 0', md: '18px' },
        boxShadow: '0 18px 40px rgba(16, 36, 27, 0.28)',
      }}
    >
      <Box aria-live="polite" sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 1.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
            <Typography sx={{ fontSize: 14, color: 'brand.navText' }}>{countText(total.count)}</Typography>
            <Typography component="span" sx={{ fontSize: 30, lineHeight: 1.1, fontWeight: 800, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
              {brl(total.cents)}
            </Typography>
          </Box>
          <Button
            onClick={onClear}
            disabled={none}
            sx={{ display: { md: 'none' }, color: 'brand.navText', '&:hover': { color: '#fff' }, '&.Mui-disabled': { color: 'brand.navText', opacity: 0.5 } }}
          >
            Limpar
          </Button>
        </Box>
        {total.splitCount > 0 && <Typography sx={{ fontSize: 13, color: '#9DB5A8' }}>{splitText(total.splitCount)}</Typography>}
      </Box>
      <Button
        variant="outlined"
        onClick={onClear}
        disabled={none}
        sx={{
          display: { xs: 'none', md: 'inline-flex' }, minHeight: 48, color: '#E8F1EC', borderColor: 'brand.ink2',
          '&:hover': { borderColor: '#E8F1EC', bgcolor: 'transparent' }, '&.Mui-disabled': { color: '#E8F1EC', borderColor: 'brand.ink2', opacity: 0.5 },
        }}
      >
        Limpar
      </Button>
      <Button
        variant="contained"
        color="secondary"
        onClick={onSave}
        disabled={none || busy}
        sx={{ minHeight: { xs: 52, md: 48 }, px: 2.75, fontSize: { xs: 17, md: 16 }, fontWeight: 700, '&.Mui-disabled': { bgcolor: '#2C4438', color: '#9DB5A8' } }}
      >
        {busy ? 'Guardando…' : none ? 'Selecione compras para guardar' : `Guardar ${brl(total.cents)}`}
      </Button>
    </Paper>
  );
}
