import { env } from "cloudflare:workers";
import main from "../../../../../public/games.json";
import archived from "../../../../../public/junkyard-games.json";
import vr from "../../../../../public/vr-games.json";
import playtest from "../../../../../playtest/catalog.json";
import { handleProfile, profileCatalogs } from "../../../../../lib/profiles.mjs";

// Both stay out of the main collection: no quests or Rhett's Choice, but they can be played, tracked and shared.
const archives = [...archived, ...vr];

const catalogs = profileCatalogs(main, archives, playtest);

export function GET(request: Request) { return handleProfile(request, env, catalogs); }
export function POST(request: Request) { return handleProfile(request, env, catalogs); }
