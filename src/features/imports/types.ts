export interface ImportResult {
  fatura: string;
  dueDate: string | null;
  total: number;
  added: number;
  duplicates: number;
  autoClassified: number;
}

export interface FaturaInfo {
  fatura: string; // YYYY-MM
  dueDate: string | null;
  lastImport: { at: string; filename: string; added: number; duplicates: number } | null;
}
