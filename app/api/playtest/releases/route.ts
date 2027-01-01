import { env } from 'cloudflare:workers';
import catalog from '../../../../playtest/catalog.json';
import main from '../../../../public/games.json';
import archived from '../../../../public/junkyard-games.json';
import vr from '../../../../public/vr-games.json';
import { handlePlaytestReleases } from '../../../../lib/playtest-releases.mjs';

// Both stay out of the main collection: no quests or Rhett's Choice, but they can be played, tracked and shared.
const archives = [...archived, ...vr];

export function GET(request: Request) {
  return handlePlaytestReleases(request, env, catalog, main, archives);
}
export function POST(request: Request) {
  return handlePlaytestReleases(request, env, catalog, main, archives);
}
