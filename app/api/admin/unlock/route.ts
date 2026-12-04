import { env } from "cloudflare:workers";
import { handleAdminUnlock } from "../../../../lib/admin-auth.mjs";

export function POST(request: Request) { return handleAdminUnlock(request, env); }
