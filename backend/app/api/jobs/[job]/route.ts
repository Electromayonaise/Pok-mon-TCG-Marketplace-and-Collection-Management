// The scheduled job routes, `POST /api/jobs/<job>?trigger=…` (Story 1.6; src/server/jobs.ts). Only
// POST is exported, so any other method is Next.js's 405.
import { handleJob } from '../../../_server/runtime.js';

export const dynamic = 'force-dynamic';
// On Vercel a function may run 300 s; `catalog-refresh` stops its own work at 4 minutes (decision log Impl-2 #55, #59).
export const maxDuration = 300;

export function POST(req: Request): Promise<Response> {
  return handleJob(req);
}
