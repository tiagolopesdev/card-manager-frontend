import mongoose, { Schema, type Model } from 'mongoose';

export interface PaymentFields {
  person: string;
  fatura: string; // YYYY-MM
  amountCents: number;
  date: string; // YYYY-MM-DD
  note: string;
  // partes quitadas por este pagamento; ausente em pagamentos da versão anterior
  allocations?: Array<{ transactionId: string; cents: number }>;
  creditCents?: number;
}

const schema = new Schema<PaymentFields>(
  {
    person: { type: String, required: true },
    fatura: { type: String, required: true },
    amountCents: { type: Number, required: true, min: 1 },
    date: { type: String, required: true },
    note: { type: String, default: '', maxlength: 120 },
    allocations: {
      type: [new Schema({ transactionId: { type: String, required: true }, cents: { type: Number, required: true, min: 1 } }, { _id: false })],
      default: undefined,
    },
    creditCents: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ person: 1, fatura: 1, date: 1 });

export const PaymentModel: Model<PaymentFields> =
  (mongoose.models.Payment as Model<PaymentFields>) ?? mongoose.model('Payment', schema);
