import { env } from "cloudflare:workers";
import main from "../../../../../public/games.json";
import archives from "../../../../../public/junkyard-games.json";
import playtest from "../../../../../playtest/catalog.json";
import { handleProfile, profileCatalogs } from "../../../../../lib/profiles.mjs";

const catalogs = profileCatalogs(main, archives, playtest);

export function GET(request: Request) { return handleProfile(request, env, catalogs); }
export function POST(request: Request) { return handleProfile(request, env, catalogs); }
