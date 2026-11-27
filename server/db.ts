import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import * as schema from "@shared/schema";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

interface PgLikeError {
  code?: string;
  message?: string;
}

function getErrorCode(err: unknown): string | undefined {
  if (err && typeof err === "object" && "code" in err) {
    const c = (err as PgLikeError).code;
    return typeof c === "string" ? c : undefined;
  }
  return undefined;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const m = (err as PgLikeError).message;
    if (typeof m === "string") return m;
  }
  return String(err);
}

let neonTransientErrorCount = 0;
let neonUnknownPoolErrorCount = 0;

const NEON_TRANSIENT_CODES = new Set([
  "57P01", // admin_shutdown — Neon idle reaper
  "57P02", // crash_shutdown
  "57P03", // cannot_connect_now
  "08000", // connection_exception
  "08003", // connection_does_not_exist
  "08006", // connection_failure
]);

function isNeonTransientPoolError(err: unknown): boolean {
  const code = getErrorCode(err);
  if (code && NEON_TRANSIENT_CODES.has(code)) return true;
  const msg = getErrorMessage(err);
  return (
    msg.includes("terminating connection due to administrator command") ||
    msg.includes("Connection terminated unexpectedly") ||
    msg.includes("ECONNRESET") ||
    msg.includes("socket hang up") ||
    msg.includes("Client has encountered a connection error")
  );
}

// Pool-level error listener. Without this, an emitted 'error' on Pool with
// no listeners crashes the Node process. We log and COUNT every pool error
// (transient or not) but never rethrow — letting the next query fail
// naturally surfaces real bugs at the request boundary while idle WS
// disconnects from Neon's serverless reaper stay non-fatal.
pool.on("error", (err: Error) => {
  const code = getErrorCode(err);
  if (isNeonTransientPoolError(err)) {
    neonTransientErrorCount += 1;
    if (neonTransientErrorCount % 10 === 1) {
      console.warn(
        `[db] Neon transient pool error swallowed (code=${code ?? "n/a"}, count=${neonTransientErrorCount}): ${err.message}`,
      );
    }
    return;
  }
  neonUnknownPoolErrorCount += 1;
  console.error(
    `[db] Unexpected pool error (logged, count=${neonUnknownPoolErrorCount}, code=${code ?? "n/a"}): ${err.message}`,
    err.stack,
  );
});

export function getNeonTransientErrorCount(): number {
  return neonTransientErrorCount;
}

export function getNeonUnknownPoolErrorCount(): number {
  return neonUnknownPoolErrorCount;
}

export const db = drizzle(pool, { schema });
