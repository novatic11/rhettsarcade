import vinext from "vinext";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { readExecutionProfile } from "./scripts/execution-profile.mjs";
import { sites } from "./build/sites-vite-plugin";
import { connectorPreview } from "./build/connector-preview-plugin.mjs";
import { playtestAssets } from "./scripts/playtest-assets.mjs";
import { studioFrame } from "./scripts/studio/dev-frame.mjs";

// Self-hosted Cloudflare deployment (Workers Builds from GitHub).
// The Worker name must match the Worker connected in the Cloudflare dashboard.
const WORKER_NAME = "rhettsarcade";
const D1_DATABASE_NAME = "rhetts-arcade-db";
const D1_DATABASE_ID = "c55ef4b0-10c0-4119-a28c-b9c7bc7e1fd5";

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const managedLinux = readExecutionProfile() === "managed-linux";

const localBindingConfig = {
  name: WORKER_NAME,
  // Serve on the free <name>.<account>.workers.dev URL.
  workers_dev: true,
  main: "./build/sites-worker.ts",
  compatibility_flags: ["nodejs_compat"],
  // Playtest's big files sit with the static files, but only the Worker may hand them out.
  assets: { binding: "ASSETS", run_worker_first: ["/_playtest/*"] },
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: D1_DATABASE_NAME,
          database_id: D1_DATABASE_ID,
          migrations_dir: "../../drizzle",
        },
      ]
    : [],
  // One relay per multiplayer match, and one inbox per player for instant message alerts.
  durable_objects: { bindings: [{ name: "ROOMS", class_name: "ArcadeRoom" }, { name: "INBOX", class_name: "ArcadeInbox" }] },
  migrations: [{ tag: "arcade-rooms-v1", new_sqlite_classes: ["ArcadeRoom"] }, { tag: "arcade-inbox-v1", new_sqlite_classes: ["ArcadeInbox"] }],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

export default defineConfig(async ({ command }) => {
  // Use Miniflare's local Request.cf placeholder unless fetching is requested.
  process.env.CLOUDFLARE_CF_FETCH_ENABLED ??= "false";
  process.env.WRANGLER_SEND_METRICS ??= "false";

  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.WRANGLER_REGISTRY_PATH ??= ".wrangler/dev-registry";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: {
      ...(managedLinux
        ? { host: "0.0.0.0", allowedHosts: ["terminal.local"] }
        : {}),
      ...(isCodexSeatbeltSandbox
        ? { watch: { useFsEvents: false, usePolling: true } }
        : {}),
    },
    plugins: [
      studioFrame(),
      playtestAssets(),
      vinext(),
      sites({ mockAuth: !managedLinux }),
      connectorPreview(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
        config: {
          ...localBindingConfig,
          ...(command === "serve"
            ? {
                services: [
                  {
                    binding: "CONNECTORS",
                    service: "sites-connector-preview",
                    entrypoint: "ConnectorPreview",
                  },
                ],
              }
            : {}),
        },
        ...(command === "serve"
          ? {
              auxiliaryWorkers: [
                {
                  config: {
                    name: "sites-connector-preview",
                    main: "./build/connector-preview-worker.mjs",
                    compatibility_date: "2026-05-15",
                  },
                },
              ],
            }
          : {}),
      }),
    ],
  };
});
