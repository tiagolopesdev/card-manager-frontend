import mongoose, { Schema, type Model } from 'mongoose';
import type { Kind } from '../types';

export interface ShareFields {
  person: string;
  cents: number;
  paidCents: number;
}

export interface TransactionFields {
  date: string; // YYYY-MM-DD
  title: string;
  amountCents: number; // positivo = compra, negativo = crédito/pagamento
  fatura: string; // YYYY-MM
  kind: Kind;
  category: string;
  categoryManual: boolean;
  key: string; // sha1(data|título|valor)
  occurrence: number; // nº da ocorrência da mesma linha no arquivo
  shares: ShareFields[]; // quem paga quanto; soma = amountCents
  saved: boolean; // a SUA parte já foi guardada na caixinha
  savedAt: Date | null;
  note: string;
  importedFrom: string;
  // campos do modelo anterior (só lidos pela migração)
  person?: string;
  half?: boolean;
}

const shareSchema = new Schema<ShareFields>(
  {
    person: { type: String, required: true },
    cents: { type: Number, required: true, min: 0 },
    paidCents: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const schema = new Schema<TransactionFields>(
  {
    date: { type: String, required: true },
    title: { type: String, required: true },
    amountCents: { type: Number, required: true },
    fatura: { type: String, required: true },
    kind: { type: String, enum: ['purchase', 'credit'], required: true },
    category: { type: String, default: 'Outros' },
    categoryManual: { type: Boolean, default: false },
    key: { type: String, required: true },
    occurrence: { type: Number, required: true, default: 1 },
    shares: { type: [shareSchema], default: undefined },
    saved: { type: Boolean, default: false },
    savedAt: { type: Date, default: null },
    note: { type: String, default: '', maxlength: 200 },
    importedFrom: { type: String, default: '' },
    person: { type: String },
    half: { type: Boolean },
  },
  { timestamps: true },
);
// a deduplicação depende deste índice único
schema.index({ key: 1, occurrence: 1 }, { unique: true });
schema.index({ fatura: 1, date: -1 });
schema.index({ 'shares.person': 1, fatura: 1 });

export const Transaction: Model<TransactionFields> =
  (mongoose.models.Transaction as Model<TransactionFields>) ?? mongoose.model('Transaction', schema);
