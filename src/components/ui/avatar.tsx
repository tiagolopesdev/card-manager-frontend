import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';

/** Avatar de pessoa: inicial (ou "Eu") sobre a cor dela. */
export function PersonAvatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const initial = name === 'Eu' ? 'Eu' : name.trim().charAt(0).toUpperCase();
  return (
    <Avatar aria-hidden="true" sx={{ width: size, height: size, bgcolor: color, color: '#fff', fontSize: size * (initial.length > 1 ? 0.34 : 0.42) }}>
      {initial}
    </Avatar>
  );
}

/** Bolinha com a cor da pessoa. */
export const Dot = ({ color, size = 10 }: { color: string; size?: number }) => (
  <Box component="span" aria-hidden="true" sx={{ width: size, height: size, borderRadius: '50%', bgcolor: color, flex: 'none', display: 'inline-block' }} />
);
