import { getFaturaInfo } from '@/features/imports/server/imports.service';
import { faturaParam, handler } from '../../_lib/handler';

type Ctx = { params: Promise<{ fatura: string }> };

/** Vencimento e última importação da fatura. */
export const GET = handler<Ctx>(async (_req, { params }) => getFaturaInfo(faturaParam.parse((await params).fatura)));
