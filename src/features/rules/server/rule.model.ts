import mongoose, { Schema, type Model } from 'mongoose';

export interface RuleFields {
  match: string;
  person: string;
  half: boolean;
}

const schema = new Schema<RuleFields>(
  {
    match: { type: String, required: true, maxlength: 60 },
    person: { type: String, required: true },
    half: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const RuleModel: Model<RuleFields> = (mongoose.models.Rule as Model<RuleFields>) ?? mongoose.model('Rule', schema);
