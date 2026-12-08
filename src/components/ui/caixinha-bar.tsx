import s from './caixinha-bar.module.css';

export interface CaixinhaSegment {
  label: string;
  color: string;
  doneCents: number; // parte cheia (guardado / recebido)
  leftCents: number; // parte hachurada (falta)
}

/**
 * A "caixinha": uma barra por pessoa, cheia no que já foi guardado ou
 * recebido e hachurada no que falta. É o elemento central do app.
 */
export function CaixinhaBar({ segments, height = 44, label }: { segments: CaixinhaSegment[]; height?: number; label: string }) {
  const parts = segments.flatMap((g) => [
    { key: `${g.label}-done`, cents: g.doneCents, color: g.color, hatch: false },
    { key: `${g.label}-left`, cents: g.leftCents, color: g.color, hatch: true },
  ]).filter((p) => p.cents > 0);
  return (
    <div role="img" aria-label={label} className={s.bar} style={{ height, borderRadius: Math.min(12, height / 2.5) }}>
      {parts.map((p) => (
        <div
          key={p.key}
          className={`${s.seg} ${p.hatch ? 'hatch' : s.solid}`}
          style={{ flex: `${p.cents} 0 0`, ['--c' as string]: p.color }}
        />
      ))}
    </div>
  );
}
