import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { brl, plural } from '@/utils/format';
import type { RuleSuggestion } from '../types';

/** "3 compras da F C Racoes estão como suas. Pela sua regra, são da Mãe." */
export function RuleSuggestionBanner({
  suggestion,
  color,
  busy,
  onApply,
}: {
  suggestion: RuleSuggestion;
  color: string;
  busy: boolean;
  onApply: () => void;
}) {
  const who = suggestion.half ? `${suggestion.person} (metade)` : suggestion.person;
  const base = suggestion.example.replace(/\s*-\s*Parcela.*$/i, '');
  return (
    <Box
      role="status"
      sx={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5,
        px: 2.25, py: 1.75, mx: { xs: 2, md: 0 }, mt: { xs: 1.5, md: 0 }, borderRadius: '14px',
        border: '1.5px dashed', borderColor: color, bgcolor: `color-mix(in srgb, ${color} 6%, #fff)`,
      }}
    >
      <Typography sx={{ fontSize: 15 }}>
        {plural(suggestion.count, 'compra', 'compras')} de <b>{base}</b> ({brl(suggestion.amountCents)}) {suggestion.count === 1 ? 'está como sua' : 'estão como suas'}.
        Pela sua regra, {suggestion.count === 1 ? 'ela é' : 'elas são'} de {who}.
      </Typography>
      <Button variant="outlined" size="small" disabled={busy} onClick={onApply}>Aplicar regra</Button>
    </Box>
  );
}
