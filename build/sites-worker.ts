import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import { handleMatchSocket } from "../lib/match-rooms.mjs";
import { handleInboxSocket } from "../lib/inbox.mjs";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

// The live relay behind multiplayer matches (see lib/match-rooms.mjs).
export { ArcadeRoom } from "../lib/arcade-room.mjs";
// Each player's live connection for new messages (see lib/inbox.mjs).
export { ArcadeInbox } from "../lib/arcade-inbox.mjs";

export default {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    if (new URL(request.url).pathname === "/api/saves/match/socket") return handleMatchSocket(request, env);
    if (new URL(request.url).pathname === "/api/saves/social/live") return handleInboxSocket(request, env);
    // Playtest files are only served by the Playtest route, which checks the password.
    if (/^\/+(_|%5f)playtest(\/|%2f|$)/i.test(new URL(request.url).pathname)) return new Response("Not found", { status: 404 });
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};
