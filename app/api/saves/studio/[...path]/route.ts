import { env } from "cloudflare:workers";
import { handleStudio } from "../../../../../lib/studio.mjs";

export function GET(request: Request) { return handleStudio(request, env); }
export function POST(request: Request) { return handleStudio(request, env); }
