import type { HTMLAttributes, ReactNode } from 'react';

/**
 * Para usar o Autocomplete dentro de um Popover/Drawer: a lista aparece
 * logo abaixo da busca, sem abrir uma segunda camada flutuante.
 */
export function InlinePopper({
  open,
  children,
  id,
  role,
}: { open: boolean; children?: ReactNode; anchorEl?: unknown; disablePortal?: boolean } & HTMLAttributes<HTMLDivElement>) {
  if (!open) return null;
  // sem a classe do Popper do MUI: com disablePortal ela usa position: absolute,
  // e a lista sairia do fluxo (o Popover não saberia a altura real)
  return <div id={id} role={role}>{children}</div>;
}

export const listboxSx = (maxHeight: number | string) => ({
  maxHeight,
  p: 0,
  '& .MuiAutocomplete-option': { minHeight: 42, gap: 1.25, borderRadius: '8px', px: 1.25 },
});
