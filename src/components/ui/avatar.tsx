export function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const initial = name === 'Eu' ? 'Eu' : name.trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden="true"
      style={{
        width: size, height: size, flex: 'none', borderRadius: '50%', background: color, color: '#fff',
        display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: size * (initial.length > 1 ? 0.34 : 0.42),
      }}
    >
      {initial}
    </span>
  );
}

export const Dot = ({ color, size = 10 }: { color: string; size?: number }) => (
  <span aria-hidden="true" style={{ width: size, height: size, borderRadius: '50%', background: color, flex: 'none', display: 'inline-block' }} />
);
