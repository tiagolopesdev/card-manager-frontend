import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <Box sx={{ py: 6, px: 2, textAlign: 'center', color: 'text.secondary', display: 'grid', gap: 1, justifyItems: 'center' }}>
      <Typography component="b" sx={{ color: 'text.primary', fontSize: 20, fontWeight: 800 }}>{title}</Typography>
      {children && <Typography sx={{ maxWidth: 420 }}>{children}</Typography>}
      {action}
    </Box>
  );
}
