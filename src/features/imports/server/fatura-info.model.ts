import mongoose, { Schema, type Model } from 'mongoose';

/** Dados da fatura vindos da importação: vencimento e última importação. */
export interface FaturaInfoFields {
  _id: string; // YYYY-MM
  dueDate: string | null;
  lastImport: { at: Date; filename: string; added: number; duplicates: number } | null;
}

const schema = new Schema<FaturaInfoFields>(
  {
    _id: { type: String, required: true },
    dueDate: { type: String, default: null },
    lastImport: {
      type: new Schema({ at: Date, filename: String, added: Number, duplicates: Number }, { _id: false }),
      default: null,
    },
  },
  { timestamps: true },
);

export const FaturaInfoModel: Model<FaturaInfoFields> =
  (mongoose.models.FaturaInfo as Model<FaturaInfoFields>) ?? mongoose.model('FaturaInfo', schema);
