import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { ME } from '@/config/constants';
import { brl } from '@/utils/format';
import type { FaturaSummary } from '../types';

/** Topo da fatura: quanto falta guardar e a caixinha dividida por pessoa. */
export function CaixinhaSummary({ summary, colors }: { summary: FaturaSummary; colors: Record<string, string> }) {
  const pct = summary.totalCents ? Math.round((summary.savedCents / summary.totalCents) * 100) : 0;
  const people = summary.byPerson.filter((p) => p.totalCents > 0);
  return (
    <Box
      component="section"
      aria-label="Caixinha desta fatura"
      sx={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
        gap: { xs: 1.75, md: '28px 48px' }, p: { xs: '12px 16px 20px', md: 3.5 }, borderRadius: { xs: 0, md: '20px' }, bgcolor: 'brand.surface',
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'brand.ink2' }}>Falta guardar na caixinha</Typography>
        <Typography component="span" sx={{ fontSize: { xs: 44, md: 'clamp(44px, 6vw, 64px)' }, lineHeight: 1, fontWeight: 800, letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>
          {brl(summary.pendingCents)}
        </Typography>
        <Typography sx={{ fontSize: 15, color: 'brand.ink2' }}>
          {summary.pendingCents === 0 && summary.totalCents > 0 && (
            <Box component="span" sx={{ color: 'success.dark', fontWeight: 600 }}>Tudo guardado. </Box>
          )}
          de {brl(summary.totalCents)} em compras. Já guardado: {brl(summary.savedCents)} ({pct}%).
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75, justifyContent: 'center' }}>
        <CaixinhaBar
          label={`${pct}% guardado. ${people.map((p) => `${p.person}: ${brl(p.totalCents)}, falta ${brl(p.pendingCents)}`).join('; ')}`}
          segments={people.map((p) => ({ label: p.person, color: colors[p.person] ?? '#888', doneCents: p.savedCents, leftCents: p.pendingCents }))}
        />
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 1.5, fontSize: 14 }}>
          {people.map((p) => (
            <Box key={p.person} sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, borderTop: 3, borderColor: colors[p.person] ?? '#888', pt: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.person === ME ? 'Você' : p.person}</Typography>
              <Typography component="b" sx={{ fontSize: 17, fontWeight: 800, whiteSpace: 'nowrap' }}>{brl(p.totalCents)}</Typography>
              <Typography variant="body2" color="text.secondary">{p.pendingCents ? `falta ${brl(p.pendingCents)}` : 'tudo guardado'}</Typography>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
