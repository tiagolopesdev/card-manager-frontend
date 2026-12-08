import type { FaturaInfo } from '../types';
import { FaturaInfoModel, type FaturaInfoFields } from './fatura-info.model';

const toInfo = (f: FaturaInfoFields): FaturaInfo => ({
  fatura: f._id,
  dueDate: f.dueDate ?? null,
  lastImport: f.lastImport ? { ...f.lastImport, at: new Date(f.lastImport.at).toISOString() } : null,
});

export async function recordImport(data: { fatura: string; dueDate: string | null; filename: string; added: number; duplicates: number }) {
  const set: Record<string, unknown> = {
    lastImport: { at: new Date(), filename: data.filename, added: data.added, duplicates: data.duplicates },
  };
  if (data.dueDate) set.dueDate = data.dueDate;
  await FaturaInfoModel.updateOne({ _id: data.fatura }, { $set: set }, { upsert: true });
}

export async function getFaturaInfo(fatura: string): Promise<FaturaInfo> {
  const f = await FaturaInfoModel.findById(fatura).lean<FaturaInfoFields>();
  return f ? toInfo(f) : { fatura, dueDate: null, lastImport: null };
}

export async function listFaturaInfo() {
  return (await FaturaInfoModel.find().lean<FaturaInfoFields[]>()).map(toInfo);
}
