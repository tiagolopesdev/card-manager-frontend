'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import { useEffect, useState } from 'react';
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
  bulkCount,
  onBulkSave,
}: {
  status: Status;
  onStatus: (s: Status) => void;
  counts: { pending: number; saved: number };
  people: Array<{ name: string; color: string }>;
  person: string;
  onPerson: (p: string) => void;
  bulkCount: number;
  onBulkSave: () => void;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const chipSx = (on: boolean) => ({
    flex: 'none', height: 36, bgcolor: '#fff', border: 1.5, borderColor: on ? 'primary.main' : 'brand.line2', fontWeight: on ? 600 : 400,
    '&:hover': { bgcolor: '#fff', borderColor: 'primary.main' },
  });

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
      {bulkCount > 0 && (
        <Button
          variant="outlined"
          size="small"
          sx={{ ml: { md: 'auto' }, ...(armed ? { borderColor: 'primary.main' } : {}) }}
          onClick={() => {
            if (!armed) return setArmed(true);
            setArmed(false);
            onBulkSave();
          }}
        >
          {armed ? `Confirmar: guardar sua parte em ${bulkCount}?` : 'Guardar sua parte das visíveis'}
        </Button>
      )}
    </Box>
  );
}
