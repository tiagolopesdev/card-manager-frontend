# Meu cartão

App em **Next.js + MongoDB** para controlar os gastos do cartão Nubank, a caixinha e quem deve o quê.

- **Fatura**: importa o CSV do Nubank sem duplicar, mostra quanto falta guardar na caixinha
  (dividido por pessoa), compras agrupadas por dia, categoria automática, deslizar para guardar no celular.
- **Pessoas**: quanto cada pessoa gastou na fatura, recebimentos registrados, o que ainda falta receber
  e regras automáticas ("descrição contém X → pessoa").
- **Histórico**: total por fatura dividido por pessoa, categorias, parcelas já comprometidas nos
  próximos meses e onde mais se gastou.

## Rodando

Requisitos: Node 20.9+ (recomendado 22) e um MongoDB (Atlas gratuito ou local).

```bash
npm install
copy .env.example .env.local      # macOS/Linux: cp .env.example .env.local
# preencha MONGODB_URI e APP_TOKEN
npm run dev                        # http://localhost:3000
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` | ESLint, incluindo as regras de arquitetura |
| `npm run typecheck` | TypeScript |
| `npm test` | Testes unitários (CSV, duplicidade, divisão, caixinha, categorias, regras, pagamentos, histórico) |
| `npm run test:e2e` | Fluxo completo contra MongoDB (`MONGODB_TEST_URI` ou MongoDB em memória) |

## Arquitetura por feature (bulletproof-react)

```
src/
├── app/                      rotas do Next (camada que COMPÕE as features)
│   ├── (app)/                telas logadas: / (fatura), /pessoas, /historico
│   │   ├── _components/      composição: fatura-view, app-frame, person-field…
│   │   └── layout.tsx        exige login (redireciona para /login)
│   ├── login/
│   ├── api/                  Route Handlers: combinam services de várias features
│   │   └── _lib/handler.ts   login + conexão + erros em JSON
│   ├── layout.tsx, provider.tsx, globals.css, manifest.ts
├── components/               UI compartilhada (sem regra de negócio)
│   ├── layouts/app-shell.tsx barra lateral / barra inferior
│   └── ui/                   segmented, caixinha-bar, avatar, notifications…
├── config/                   constantes, rotas, variáveis de ambiente, tema do MUI (theme.ts)
├── lib/                      db (Mongoose), api-client, react-query, errors
├── utils/                    formatação (R$, datas, textos)
└── features/
    ├── auth/                 sessão por cookie e tela de login
    ├── transactions/         compras: CSV, duplicidade, categorias, caixinha, lista
    ├── imports/              botão de importar, vencimento e última importação
    ├── people/               pessoas, recebimentos, extrato, combobox "De quem"
    ├── rules/                regras automáticas e sugestões
    └── history/              cálculos e gráficos do histórico
```

Cada feature segue a mesma forma, com só as pastas de que precisa:

```
features/<nome>/
├── api/          hooks do React Query que chamam /api (navegador)
├── components/   componentes da feature
├── lib/          lógica pura, testável sem banco
├── server/       models do Mongoose e services (só no servidor)
└── types.ts
```

### Interface: Material UI

Os componentes usam o [MUI](https://mui.com/material-ui/) (`Box`, `Button`, `TextField`,
`ToggleButtonGroup`, `Chip`, `Checkbox`, `Tabs`, `Autocomplete`, `Popover`, `Drawer`,
`BottomNavigation`…) com o estilo no `sx`. Não há CSS modules.

- **Tema:** `src/config/theme.ts` guarda a identidade do app: verde-escuro (`primary`), esmeralda
  para dinheiro guardado (`secondary`/`success`), a fonte Schibsted Grotesk, botões sem caixa alta e
  sem sombra, e as cores extras em `palette.brand` (ex.: `sx={{ bgcolor: 'brand.surface' }}`).
- **Celular:** o ponto de quebra `md` é 761px, então `{ xs: …, md: … }` no `sx` separa celular e
  computador do mesmo jeito que antes.
- **Raio da borda no `sx`:** número é multiplicado por 10 (`shape.borderRadius`); use texto, como
  `borderRadius: '14px'`.
- **Next.js:** `AppRouterCacheProvider` (em `app/layout.tsx`) injeta o CSS do MUI na renderização
  do servidor; `ThemeProvider` e `CssBaseline` ficam em `app/provider.tsx`.
- `globals.css` ficou só com regras globais (foco visível e o hachurado `.hatch`).

### Regras de dependência

O fluxo é sempre **shared → features → app**:

- uma feature **não importa outra**. Quando uma tela precisa de duas (a lista de compras com o
  campo "De quem" da feature de pessoas), a combinação acontece em `src/app`, passando
  componentes por props (`renderPerson`, `renderPicker`);
- no servidor vale o mesmo: a importação, por exemplo, usa regras + pessoas + compras, então
  quem orquestra é a rota `src/app/api/import/route.ts`;
- `components`, `config`, `lib` e `utils` não importam features nem `app`.

Essas regras são verificadas pelo ESLint (`import/no-restricted-paths` em `eslint.config.mjs`):
`npm run lint` falha se alguém quebrar a arquitetura. Ao criar uma feature, adicione o nome dela
na lista `FEATURES` desse arquivo.

Seguindo o bulletproof-react, não há arquivos `index.ts` (barrel): importe direto do arquivo.

## Dados (MongoDB)

| Coleção | Conteúdo |
| --- | --- |
| `transactions` | Compras e créditos, com as partes de cada pessoa. Índice único `{key, occurrence}` impede duplicatas |
| `people` | Pessoas cadastradas e cor de cada uma ("Eu" não é gravado) |
| `payments` | Pagamentos recebidos, com as partes que cada um quitou |
| `rules` | Regras automáticas |
| `faturainfos` | Vencimento e última importação de cada fatura |
| `meta` | Marcadores de migração |

**Migração automática**: a versão anterior guardava pessoas e regras num documento `settings`.
Na primeira vez que a tela de pessoas ou de regras é aberta, elas são copiadas para as coleções
novas. Compras antigas sem categoria recebem uma categoria sugerida ao serem lidas.

### Duplicidade

Uma movimentação é a mesma quando **data + título + valor** são iguais. Linhas idênticas no mesmo
arquivo recebem um número de ocorrência (1, 2…), então duas compras iguais no mesmo dia continuam
sendo duas. Parcelas mudam de título a cada mês ("Parcela 3/10" → "4/10") e entram como novas.

### Dividir e receber

Cada compra tem **partes**: quem paga quanto, em reais. A soma das partes é o valor da compra.

- **Dividir** (no campo "De quem" da compra): "De uma pessoa" resolve o caso comum com um clique
  (inclusive "½ pessoa"); "Dividir valor" define quanto é de cada um, com os atalhos "Meio a meio",
  "Partes iguais entre todos" e "O resto fica comigo". Dividir **não guarda nada** na caixinha.
- **Guardar** (o círculo de cada compra ou deslizar no celular) marca só a **sua** parte como guardada.
- **Registrar pagamento** (em Pessoas): marque as partes que a pessoa pagou, ou use "Outro valor"
  (abate das partes mais antigas primeiro; o que sobrar fica como crédito). O valor entra na caixinha
  e essas partes contam como guardadas. Apagar o pagamento devolve as partes para "a receber".
- Não dá para diminuir ou tirar a parte de quem já pagou mais do que a nova parte, nem excluir uma
  compra com pagamento registrado: apague o pagamento antes.

"Falta guardar" = valor das compras − (suas partes guardadas + o que os outros já pagaram).

**Migração automática** (na primeira requisição depois de atualizar): compras com "pessoa" e
"metade" viram partes; compras de outra pessoa que estavam marcadas como guardadas ficam com a
parte dela paga; pagamentos antigos são distribuídos pelas partes mais antigas.

### Selecionar e somar

Na fatura, **Selecionar** (ou tocar e segurar uma compra no celular) liga o modo seleção: cada
compra ganha um quadradinho e a barra embaixo mostra quantas estão selecionadas e a soma. O botão
**Guardar R$ X** guarda a sua parte de todas de uma vez, com **Desfazer**.

- Soma só a **sua parte** de cada compra; compras só de outras pessoas e as já guardadas ficam de fora
  (`features/transactions/lib/selection.ts`).
- Só contam as compras visíveis: mudar filtro ou busca tira da soma as que sumiram da lista.
- Trocar de fatura, **Cancelar**, o X (celular) ou Esc saem da seleção.

## Login

Uma senha (`APP_TOKEN`). O servidor grava um cookie `httpOnly` válido por 180 dias; trocar o
`APP_TOKEN` desconecta todos os aparelhos. Em produção use **HTTPS** (cookie seguro e instalação
do app no celular).

> `tests/fixtures` contém uma fatura real. Troque por dados fictícios antes de publicar o código.
