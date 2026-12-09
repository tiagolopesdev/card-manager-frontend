import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

/** Fundo levemente tingido com a cor da pessoa. */
export function PersonCard({ color, label, children }: { color: string; label: string; children: ReactNode }) {
  return (
    <Box
      component="section"
      aria-label={label}
      sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: { xs: 2.5, md: 3.5 }, borderRadius: '20px', bgcolor: `color-mix(in srgb, ${color} 5%, #fff)` }}
    >
      {children}
    </Box>
  );
}

/** Número com rótulo; "big" é o valor principal (ocupa a linha toda no celular). */
export function Stat({ label, value, color, big = false }: { label: string; value: string; color?: string; big?: boolean }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, fontSize: 14, color: 'text.secondary', ...(big ? { gridColumn: { xs: '1 / -1', md: 'auto' } } : {}) }}>
      {label}
      <Typography
        component="b"
        sx={{
          fontWeight: 800, whiteSpace: 'nowrap', color: big && color ? `color-mix(in srgb, ${color} 75%, #000)` : 'text.primary',
          fontSize: big ? { xs: 36, md: 40 } : 24, lineHeight: big ? 1.05 : 1.3, letterSpacing: big ? '-0.02em' : 0,
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
