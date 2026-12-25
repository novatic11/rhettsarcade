import { env } from "cloudflare:workers";
import { handleMatch } from "../../../../../lib/match-rooms.mjs";

export function POST(request: Request) { return handleMatch(request, env); }
