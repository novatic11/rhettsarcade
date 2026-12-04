import { env } from "cloudflare:workers";
import { handleLoginLog } from "../../../lib/login-log.mjs";

export function GET(request: Request) { return handleLoginLog(request, env); }
