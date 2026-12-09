import Box from '@mui/material/Box';

export interface CaixinhaSegment {
  label: string;
  color: string;
  doneCents: number; // parte cheia (guardado / pago)
  leftCents: number; // parte hachurada (falta)
}

/**
 * A "caixinha": uma barra por pessoa, cheia no que já foi guardado ou
 * pago e hachurada no que falta. É o elemento central do app.
 */
export function CaixinhaBar({ segments, height = 44, label }: { segments: CaixinhaSegment[]; height?: number; label: string }) {
  const parts = segments
    .flatMap((g) => [
      { key: `${g.label}-done`, cents: g.doneCents, color: g.color, hatch: false },
      { key: `${g.label}-left`, cents: g.leftCents, color: g.color, hatch: true },
    ])
    .filter((p) => p.cents > 0);
  return (
    <Box
      role="img"
      aria-label={label}
      sx={{ display: 'flex', gap: '3px', height, borderRadius: `${Math.min(12, height / 2.5)}px`, overflow: 'hidden', bgcolor: 'divider' }}
    >
      {parts.map((p) => (
        <Box
          key={p.key}
          className={p.hatch ? 'hatch' : undefined}
          sx={{ flex: `${p.cents} 0 0`, minWidth: 3, ...(p.hatch ? {} : { bgcolor: p.color }) }}
          style={{ ['--c' as string]: p.color }}
        />
      ))}
    </Box>
  );
}
