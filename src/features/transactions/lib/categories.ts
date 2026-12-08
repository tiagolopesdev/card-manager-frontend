import { normalizeTitle } from './title';

/**
 * Categorias sugeridas pelo nome do estabelecimento. A primeira que
 * combinar vence; o usuário pode trocar a categoria de qualquer compra.
 */
export const CATEGORIES = [
  { name: 'Compras', match: /amazon br|mercadolivre|mercado livre|americanas|shopee|magalu|boticario|blocobox|loja|runningland/ },
  { name: 'Mercado', match: /supermerc|mercado\b|ki preco|mix mateus|vantagem|atacad|assai|carrefour|bebidas|hortifruti|guarana/ },
  { name: 'Restaurantes', match: /restaur|grill|burger|pizza|cucina|lanchonete|padaria|panificadora|divino|kike|arpoador|portela|ifood|\bcafe\b|\bbar\b|acai/ },
  { name: 'Farmácia', match: /farmac|drogar|paguemenos|drogasil|pague menos|bigfort/ },
  { name: 'Pet', match: /racoes|\bpet\b|petz|cobasi|veterin/ },
  { name: 'Saúde', match: /clinica|otica|odonto|laborat|hospital|medic|academia/ },
  { name: 'Contas', match: /energ|\btim\b|\bvivo\b|\bclaro\b|\boi\b|internet|saneamento/ },
  { name: 'Assinaturas', match: /spotify|netflix|claude|anthropic|youtube|prime video|disney|hbo|apple\.com|google|steam/ },
  { name: 'Transporte', match: /posto|autoposto|combust|estacionamento|\buber\b|\b99\b|cabify|bezerraautocenter|auto ?center/ },
  { name: 'Taxas', match: /iof|tarifa|juros|anuidade/ },
] as const;

export const OTHER = 'Outros';
export const CATEGORY_NAMES = [...CATEGORIES.map((c) => c.name), OTHER];

export function categorize(title: string): string {
  const t = normalizeTitle(title);
  return CATEGORIES.find((c) => c.match.test(t))?.name ?? OTHER;
}
