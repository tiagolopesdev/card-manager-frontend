import { recordImport } from '@/features/imports/server/imports.service';
import { listPeopleNames } from '@/features/people/server/people.service';
import { findRule } from '@/features/rules/lib/match';
import { listRules } from '@/features/rules/server/rules.service';
import { CsvFormatError, faturaFromFile, parseNubankCsv, withKeys } from '@/features/transactions/lib/nubank-csv';
import { legacyShares } from '@/features/transactions/lib/shares';
import { insertNewRows } from '@/features/transactions/server/transactions.service';
import { ME } from '@/config/constants';
import { HttpError } from '@/lib/errors';
import { handler } from '../_lib/handler';

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Importa o CSV da fatura (multipart, campo "file"):
 * lê o arquivo, classifica pelas regras, grava só o que é novo e
 * registra vencimento e resultado da importação.
 */
export const POST = handler(async (req) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) throw new HttpError(400, 'Envie o arquivo CSV no campo "file".');
  if (file.size > MAX_BYTES) throw new HttpError(413, 'Arquivo grande demais (máx. 2 MB).');

  let rows;
  try {
    rows = withKeys(parseNubankCsv(await file.text()));
  } catch (e) {
    if (e instanceof CsvFormatError) throw new HttpError(400, e.message);
    throw e;
  }
  const { fatura, dueDate } = faturaFromFile(file.name, rows);
  const [rules, people] = await Promise.all([listRules(), listPeopleNames()]);

  const classified = rows.map((r) => {
    const rule = r.amountCents > 0 ? findRule(r.title, rules, people) : undefined;
    const shares = legacyShares(r.amountCents, rule?.person ?? ME, rule?.half ?? false, false).map(({ person, cents }) => ({ person, cents }));
    return { ...r, shares, byRule: !!rule && rule.person !== ME };
  });
  const { inserted } = await insertNewRows(classified, { fatura, filename: file.name });
  const result = {
    fatura,
    dueDate,
    total: rows.length,
    added: inserted.length,
    duplicates: rows.length - inserted.length,
    autoClassified: inserted.filter((i) => classified[i].byRule).length,
  };
  await recordImport({ fatura, dueDate, filename: file.name, added: result.added, duplicates: result.duplicates });
  return result;
});
