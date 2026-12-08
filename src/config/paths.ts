/** Rotas da aplicação, num lugar só (bulletproof-react: config/paths). */
export const paths = {
  login: '/login',
  fatura: (fatura?: string) => (fatura ? `/?fatura=${fatura}` : '/'),
  pessoas: (person?: string) => (person ? `/pessoas?p=${encodeURIComponent(person)}` : '/pessoas'),
  historico: '/historico',
} as const;
