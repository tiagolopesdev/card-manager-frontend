'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { Dot } from '@/components/ui/avatar';
import type { Rule } from '../types';

export interface RuleTarget {
  person: string;
  half: boolean;
}

/**
 * Regras "descrição contém X → pessoa". A escolha da pessoa chega por
 * renderPicker, para esta feature não depender da feature de pessoas.
 */
export function RulesPanel({
  rules,
  colors,
  defaultTarget,
  renderPicker,
  onCreate,
  onDelete,
  onApplyAll,
  applying,
}: {
  rules: Rule[];
  colors: Record<string, string>;
  defaultTarget: RuleTarget;
  renderPicker: (value: RuleTarget, onChange: (v: RuleTarget) => void) => ReactNode;
  onCreate: (r: { match: string } & RuleTarget) => Promise<unknown>;
  onDelete: (id: string) => void;
  onApplyAll: () => void;
  applying: boolean;
}) {
  const [match, setMatch] = useState('');
  const [target, setTarget] = useState<RuleTarget | null>(null);
  const value = target ?? defaultTarget;

  return (
    <Box component="section" aria-label="Regras automáticas" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box>
        <Typography variant="h2">Regras automáticas</Typography>
        <Typography variant="body2" color="text.secondary">Ao importar, uma compra cuja descrição contém o texto já entra como da pessoa escolhida.</Typography>
      </Box>
      {rules.length === 0 && <Typography variant="body2" color="text.secondary">Nenhuma regra ainda.</Typography>}
      {rules.map((r) => (
        <Box key={r.id} sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1, py: 1.25, borderTop: 1, borderColor: 'divider' }}>
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
            contém <Box component="b" sx={{ fontWeight: 600 }}>{r.match}</Box> → <Dot color={colors[r.person] ?? '#999'} /> {r.half ? `½ ${r.person}` : r.person}
          </Box>
          <Button size="small" onClick={() => onDelete(r.id)} aria-label={`Remover regra ${r.match}`}>Remover</Button>
        </Box>
      ))}
      <Box
        component="form"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (match.trim().length < 2) return;
          await onCreate({ match: match.trim(), ...value }).then(() => setMatch('')).catch(() => {});
        }}
      >
        <TextField
          value={match}
          placeholder="Texto, por exemplo: f c racoes"
          onChange={(e) => setMatch(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 60, 'aria-label': 'Texto da descrição' } }}
          sx={{ flex: '1 1 200px', '& .MuiOutlinedInput-root': { minHeight: 44 }, '& input': { py: 1.1 } }}
        />
        <Box sx={{ flex: '1 1 180px' }}>{renderPicker(value, setTarget)}</Box>
        <Button type="submit" variant="contained" size="small">Criar regra</Button>
      </Box>
      {rules.length > 0 && (
        <Button variant="outlined" size="small" sx={{ alignSelf: 'start' }} disabled={applying} onClick={onApplyAll}>
          Aplicar regras às compras pendentes
        </Button>
      )}
    </Box>
  );
}
