'use client';

import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

/** Escolha única entre poucas opções (ex.: Pendentes / Guardados / Todos). */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <ToggleButtonGroup exclusive aria-label={label} value={value} onChange={(_, v: T | null) => v !== null && onChange(v)}>
      {options.map((o) => (
        <ToggleButton key={String(o.value)} value={o.value}>
          {o.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
