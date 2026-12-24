import { env } from "cloudflare:workers";
import main from "../../../../../public/games.json";
import archives from "../../../../../public/junkyard-games.json";
import playtest from "../../../../../playtest/catalog.json";
import { handleSocial } from "../../../../../lib/social.mjs";

const catalogs = {
  games: new Map([...playtest, ...archives, ...main].map(game => [game.id, game])),
  invitable: new Set([...main, ...archives].map(game => game.id)),
};

export function GET(request: Request) { return handleSocial(request, env, catalogs); }
export function POST(request: Request) { return handleSocial(request, env, catalogs); }
