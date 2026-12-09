import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { PersonAvatar } from '@/components/ui/avatar';
import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { paths } from '@/config/paths';
import { brl, faturaMonth } from '@/utils/format';
import type { PersonBalance } from '../types';
import { PersonCard, Stat } from './person-card';

/** Cartão do dono: a sua parte na fatura e quanto falta guardar. */
export function MeCard({ me, fatura }: { me: PersonBalance; fatura: string }) {
  return (
    <PersonCard color={me.color} label="Você">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
        <PersonAvatar name={me.name} color={me.color} size={56} />
        <Box>
          <Typography variant="h2" sx={{ fontSize: 28 }}>Você</Typography>
          <Typography variant="body2" color="text.secondary">Sua parte nas compras de {faturaMonth(fatura)}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 2 }}>
        <Stat label="Falta guardar" value={brl(me.owedCents)} color={me.color} big />
        <Stat label="Sua parte" value={brl(me.totalCents)} />
        <Stat label="Já guardado" value={brl(me.paidCents)} />
      </Box>
      {me.totalCents > 0 && (
        <CaixinhaBar height={14} label={`Guardado ${brl(me.paidCents)} de ${brl(me.totalCents)}`} segments={[{ label: 'Eu', color: me.color, doneCents: me.paidCents, leftCents: me.owedCents }]} />
      )}
      <Box>
        <Button variant="contained" component={Link} href={paths.fatura(fatura)}>Ver compras pendentes</Button>
      </Box>
    </PersonCard>
  );
}
