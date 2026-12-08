export interface Rule {
  id: string;
  match: string; // texto que a descrição deve conter
  person: string;
  half: boolean;
}

/** Compras pendentes que uma regra reclassificaria. */
export interface RuleSuggestion {
  ruleId: string;
  match: string;
  person: string;
  half: boolean;
  count: number;
  amountCents: number;
  example: string;
}
