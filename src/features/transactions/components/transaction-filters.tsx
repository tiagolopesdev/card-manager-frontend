'use client';

import CheckBoxOutlined from '@mui/icons-material/CheckBoxOutlined';
import CloseRounded from '@mui/icons-material/CloseRounded';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { Dot } from '@/components/ui/avatar';
import { Segmented } from '@/components/ui/segmented';
import type { Status } from '../types';

export function TransactionFilters({
  status,
  onStatus,
  counts,
  people,
  person,
  onPerson,
  selecting,
  selectedCount,
  onStartSelecting,
  onStopSelecting,
  onSelectAll,
}: {
  status: Status;
  onStatus: (s: Status) => void;
  counts: { pending: number; saved: number };
  people: Array<{ name: string; color: string }>;
  person: string;
  onPerson: (p: string) => void;
  selecting: boolean;
  selectedCount: number;
  onStartSelecting: () => void;
  onStopSelecting: () => void;
  onSelectAll: () => void;
}) {

  const chipSx = (on: boolean) => ({
    flex: 'none', height: 36, bgcolor: '#fff', border: 1.5, borderColor: on ? 'primary.main' : 'brand.line2', fontWeight: on ? 600 : 400,
    '&:hover': { bgcolor: '#fff', borderColor: 'primary.main' },
  });

  if (selecting) {
    // modo seleção: no celular vira um cabeçalho preso no topo (X, contagem, todas)
    return (
      <Box
        sx={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: { xs: 0.5, md: '10px 20px' },
          position: { xs: 'sticky', md: 'static' }, top: 0, zIndex: 5,
          px: { xs: 1, md: 0 }, py: { xs: 1, md: 0 }, bgcolor: { xs: 'brand.surface', md: 'transparent' },
          borderBottom: { xs: 1, md: 0 }, borderColor: 'divider',
        }}
      >
        <IconButton aria-label="Sair da seleção" onClick={onStopSelecting} sx={{ display: { md: 'none' }, width: 44, height: 44, color: 'text.primary' }}>
          <CloseRounded />
        </IconButton>
        <Typography aria-live="polite" sx={{ display: { md: 'none' }, flex: 1, fontSize: 20, fontWeight: 800 }}>
          {selectedCount === 0 ? 'Nenhuma selecionada' : selectedCount === 1 ? '1 selecionada' : `${selectedCount} selecionadas`}
        </Typography>
        <Typography sx={{ display: { xs: 'none', md: 'block' }, fontSize: 15, color: 'brand.ink2' }}>
          Clique nas compras para somar. Só entra a sua parte de cada uma.
        </Typography>
        <Box sx={{ ml: { md: 'auto' }, display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" onClick={onSelectAll} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>Selecionar todas as visíveis</Button>
          <Button size="small" onClick={onSelectAll} sx={{ display: { md: 'none' }, color: 'brand.emInk', fontSize: 15 }}>Selecionar todas</Button>
          <Button variant="outlined" size="small" onClick={onStopSelecting} sx={{ display: { xs: 'none', md: 'inline-flex' }, borderColor: 'primary.main' }}>Cancelar</Button>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: { xs: 1.25, md: '10px 20px' },
        px: { xs: 2, md: 0 }, py: { xs: 1.5, md: 0 }, borderBottom: { xs: 1, md: 0 }, borderColor: 'divider',
      }}
    >
      <Segmented
        label="Situação"
        value={status}
        onChange={onStatus}
        options={[
          { value: 'pending', label: `Pendentes ${counts.pending}` },
          { value: 'saved', label: `Guardados ${counts.saved}` },
          { value: 'all', label: 'Todos' },
        ]}
      />
      <Box role="group" aria-label="De quem" sx={{ display: 'flex', gap: 1, flexWrap: { xs: 'nowrap', md: 'wrap' }, overflowX: { xs: 'auto', md: 'visible' }, width: { xs: '100%', md: 'auto' }, pb: { xs: 0.25, md: 0 } }}>
        <Chip label="Todos" clickable aria-pressed={person === ''} onClick={() => onPerson('')} sx={chipSx(person === '')} />
        {people.map((p) => (
          <Chip
            key={p.name}
            clickable
            aria-pressed={person === p.name}
            onClick={() => onPerson(person === p.name ? '' : p.name)}
            icon={<Box sx={{ pl: 0.5, display: 'flex' }}><Dot color={p.color} /></Box>}
            label={p.name}
            sx={chipSx(person === p.name)}
          />
        ))}
      </Box>
      <Button
        variant="outlined"
        size="small"
        startIcon={<CheckBoxOutlined />}
        onClick={onStartSelecting}
        sx={{ ml: { md: 'auto' } }}
      >
        Selecionar
      </Button>
    </Box>
  );
}
