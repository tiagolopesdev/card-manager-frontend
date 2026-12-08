import { z } from 'zod';
import { setSaved } from '@/features/transactions/server/transactions.service';
import { handler, json } from '../../_lib/handler';

/** { ids: string[], saved?: boolean } */
export const POST = handler(async (req) => {
  const { ids, saved } = z.object({ ids: z.array(z.string()), saved: z.boolean().default(true) }).parse(await json(req));
  return setSaved(ids, saved);
});
