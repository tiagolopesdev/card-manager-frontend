import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { CaixinhaBar } from '@/components/ui/caixinha-bar';
import { buttonClass } from '@/components/ui/button';
import { paths } from '@/config/paths';
import { brl, faturaMonth } from '@/utils/format';
import type { PersonBalance } from '../types';
import s from './people.module.css';

/** Cartão do dono: a sua parte na fatura e quanto falta guardar. */
export function MeCard({ me, fatura }: { me: PersonBalance; fatura: string }) {
  return (
    <section aria-label="Você" className={s.card} style={{ ['--c' as string]: me.color }}>
      <div className={s.who}>
        <Avatar name={me.name} color={me.color} size={56} />
        <div>
          <h2>Você</h2>
          <span>Sua parte nas compras de {faturaMonth(fatura)}</span>
        </div>
      </div>
      <div className={s.stats}>
        <div className={`${s.stat} ${s.owed}`}>Falta guardar<b>{brl(me.owedCents)}</b></div>
        <div className={s.stat}>Sua parte<b>{brl(me.totalCents)}</b></div>
        <div className={s.stat}>Já guardado<b>{brl(me.paidCents)}</b></div>
      </div>
      {me.totalCents > 0 && (
        <CaixinhaBar height={14} label={`Guardado ${brl(me.paidCents)} de ${brl(me.totalCents)}`} segments={[{ label: 'Eu', color: me.color, doneCents: me.paidCents, leftCents: me.owedCents }]} />
      )}
      <div>
        <Link className={buttonClass('primary')} href={`${paths.fatura(fatura)}`}>Ver compras pendentes</Link>
      </div>
    </section>
  );
}
