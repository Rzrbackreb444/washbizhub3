// ── Cold-start probe launcher ────────────────────────────────────────────
// Uptime monitors saw ~9s "outages" on every autoscale scale-from-zero:
// dist/index.js takes ~7s of module-graph evaluation before its early-listen
// socket opens, so probes on / failed until then. This launcher has ZERO
// heavy imports (node:http only, built unbundled), opens the HTTP socket
// within milliseconds of process start, answers probe paths with 200, then
// dynamically imports the real server bundle and hands the live socket over
// via globalThis.__launcherHandoff — the app swaps in its request handler on
// the same server, so there is never an EADDRINUSE or a dropped connection.
//
// Probe semantics mirror server/index.ts:
//   /healthz, /__health        → 200 always
//   GET / without text/html    → 200 "ok" (deploy/uptime probes)
//   everything else            → retryable 503 until the app takes over
//
// Port: must be the localPort mapped to externalPort 80 in .replit (5000) —
// that is what the Autoscale probe targets; injected PORT is NOT it.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

const PORT = 5000;
const t0 = Date.now();

// The deployment run command invokes this file directly rather than through
// `npm run start`, so npm does not inject NODE_ENV=production for us. Set it
// before importing the bundled app; otherwise Express defaults to development
// mode and the server loads Vite instead of serving the production bundle.
process.env.NODE_ENV = "production";

function probeHandler(req: IncomingMessage, res: ServerResponse): void {
  const url = (req.url || "").split("?")[0];
  if (url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", booting: true, timestamp: Date.now() }));
    return;
  }
  if (url === "/__health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  const accept = String(req.headers["accept"] || "").toLowerCase();
  if (url === "/" && req.method === "GET" && !accept.includes("text/html")) {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  res.writeHead(503, { "retry-after": "3", "content-type": "text/plain" });
  res.end("Starting up — retry shortly");
}

const server: Server = createServer(probeHandler);
server.on("error", (err) => {
  // Without an open socket the probe can never pass — fail fast and loud.
  console.error(`[LAUNCHER] FATAL bind error on :${PORT} —`, err);
  process.exit(1);
});
server.listen({ port: PORT, host: "0.0.0.0" }, () => {
  console.log(`[LAUNCHER] probe socket open on :${PORT} in ${Date.now() - t0}ms — loading app bundle…`);
});

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
(globalThis as any).__launcherHandoff = (appHandler: Handler): Server => {
  server.removeListener("request", probeHandler);
  server.on("request", appHandler);
  console.log(`[LAUNCHER] socket handed to app after ${Date.now() - t0}ms`);
  return server;
};

// Load the real server. It detects __launcherHandoff and reuses this socket
// instead of calling listen() itself.
import("./index.js").catch((err) => {
  console.error("[LAUNCHER] app bundle failed to load:", err);
  process.exit(1);
});
