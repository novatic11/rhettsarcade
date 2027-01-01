import { env } from 'cloudflare:workers';
import main from '../../../public/games.json';
import archived from '../../../public/junkyard-games.json';
import vr from '../../../public/vr-games.json';
import playtest from '../../../playtest/catalog.json';
import { handlePresence } from '../../../lib/presence.mjs';

// Both stay out of the main collection: no quests or Rhett's Choice, but they can be played, tracked and shared.
const archives = [...archived, ...vr];

const publicGames = new Map([...main, ...archives].map(game => [game.id, game]));
const playtestGames = new Map(playtest.map(game => [game.id, game]));

export function POST(request: Request) {
  return handlePresence(request, env.DB, publicGames, playtestGames);
}
