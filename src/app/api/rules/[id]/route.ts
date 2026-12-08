import { deleteRule } from '@/features/rules/server/rules.service';
import { handler } from '../../_lib/handler';

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = handler<Ctx>(async (_req, { params }) => deleteRule((await params).id));
