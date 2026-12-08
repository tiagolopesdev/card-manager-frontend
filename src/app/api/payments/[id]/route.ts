import { handler } from '../../_lib/handler';
import { removePayment } from '../../_lib/payments';

type Ctx = { params: Promise<{ id: string }> };

/** Apaga o pagamento e devolve as partes que ele tinha quitado para "a receber". */
export const DELETE = handler<Ctx>(async (_req, { params }) => removePayment((await params).id));
