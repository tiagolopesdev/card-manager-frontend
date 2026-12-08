import mongoose, { Schema, type Model } from 'mongoose';

export interface PersonFields {
  name: string;
  color: string;
}

const schema = new Schema<PersonFields>(
  {
    name: { type: String, required: true, maxlength: 30 },
    color: { type: String, required: true },
  },
  { timestamps: true },
);
schema.index({ name: 1 }, { unique: true, collation: { locale: 'pt', strength: 2 } });

export const PersonModel: Model<PersonFields> =
  (mongoose.models.Person as Model<PersonFields>) ?? mongoose.model('Person', schema);
