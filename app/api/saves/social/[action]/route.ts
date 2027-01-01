import { env } from "cloudflare:workers";
import main from "../../../../../public/games.json";
import archived from "../../../../../public/junkyard-games.json";
import vr from "../../../../../public/vr-games.json";
import playtest from "../../../../../playtest/catalog.json";
import { handleSocial } from "../../../../../lib/social.mjs";

// Both stay out of the main collection: no quests or Rhett's Choice, but they can be played, tracked and shared.
const archives = [...archived, ...vr];

const catalogs = {
  // Card Clash is part of the launcher, so it isn't in games.json, but friends can be invited to a match.
  games: new Map([...playtest, ...archives, ...main, { id: "card-clash", title: "Card Clash" }].map(game => [game.id, game])),
  invitable: new Set([...main, ...archives].map(game => game.id)),
};

export function GET(request: Request) { return handleSocial(request, env, catalogs); }
export function POST(request: Request) { return handleSocial(request, env, catalogs); }
