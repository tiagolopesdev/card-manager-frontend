'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { notify, notifyError } from '@/components/ui/notifications';
import { ME } from '@/config/constants';
import { useAddPerson } from '@/features/people/api/add-person';
import { useBalances } from '@/features/people/api/get-people';
import { MeCard } from '@/features/people/components/me-card';
import { PeopleList } from '@/features/people/components/people-list';
import s from '@/features/people/components/people.module.css';
import { PersonStatement } from '@/features/people/components/person-statement';
import { useApplyRules, useCreateRule, useDeleteRule, useRules } from '@/features/rules/api/rules';
import { RulesPanel } from '@/features/rules/components/rules-panel';
import { faturaMonth, plural } from '@/utils/format';
import { PersonField } from '../../_components/person-field';
import { useSelectedFatura } from '../../_components/use-selected-fatura';

/** Tela de pessoas: saldo de cada uma, extrato, recebimentos e regras. */
export function PeopleView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { fatura, faturas, isLoading } = useSelectedFatura();
  const balances = useBalances(fatura);
  const rules = useRules();
  const add = useAddPerson({ onError: notifyError });
  const createRule = useCreateRule({ onSuccess: () => notify('Regra criada. Vale para as próximas importações.'), onError: notifyError });
  const deleteRule = useDeleteRule({ onError: notifyError });
  const applyRules = useApplyRules({ onSuccess: (n) => notify(n ? `${plural(n, 'compra reclassificada', 'compras reclassificadas')}.` : 'Nenhuma compra pendente para reclassificar.'), onError: notifyError });

  const list = balances.data ?? [];
  const others = list.filter((b) => b.name !== ME);
  const wanted = params.get('p');
  const selected = list.some((b) => b.name === wanted) ? wanted! : (others[0]?.name ?? ME);
  const select = (name: string) => {
    const next = new URLSearchParams(params);
    next.set('p', name);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const colors = Object.fromEntries(list.map((b) => [b.name, b.color]));

  if (isLoading || (fatura && balances.isLoading)) return <EmptyState title="Carregando…" />;
  if (!faturas.length) return <EmptyState title="Nenhuma fatura ainda">Importe uma fatura para ver quanto cada pessoa gastou.</EmptyState>;

  return (
    <>
      <div className={s.layout}>
        <div className={s.listCol}>
          <div>
            <h1 className={s.title}>Pessoas</h1>
            <p className={s.lead}>Quanto cada pessoa gastou no seu cartão em {faturaMonth(fatura)} e quanto ainda falta acertar.</p>
          </div>
          <PeopleList
            balances={list}
            selected={selected}
            onSelect={select}
            onAdd={async (name) => {
              const p = await add.mutateAsync(name);
              select(p.name);
            }}
          />
        </div>
        <div className={s.detail}>
          {selected === ME ? (
            list.find((b) => b.name === ME) && <MeCard me={list.find((b) => b.name === ME)!} fatura={fatura} />
          ) : (
            <PersonStatement
              key={`${selected}|${fatura}`}
              person={selected}
              fatura={fatura}
              onNotify={(t, undo) => notify(t, undo ? { action: { label: 'Desfazer', run: undo } } : {})}
              onError={notifyError}
              onRemoved={() => {
                notify(`${selected} removida.`);
                select(ME);
              }}
            />
          )}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 28 }} className={s.detail}>
        <RulesPanel
          rules={rules.data ?? []}
          colors={colors}
          defaultTarget={{ person: others[0]?.name ?? ME, half: false }}
          renderPicker={(value, onChange) => <PersonField variant="field" align="left" ariaLabel="Pessoa da regra" value={value} onChange={onChange} />}
          onCreate={(r) => createRule.mutateAsync(r)}
          onDelete={(id) => deleteRule.mutate(id)}
          onApplyAll={() => applyRules.mutate({})}
          applying={applyRules.isPending}
        />
      </div>
    </>
  );
}
