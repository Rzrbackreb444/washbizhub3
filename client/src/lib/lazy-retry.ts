import { lazy as reactLazy, type ComponentType } from "react";
import { isChunkLoadError } from "./error-reporter";

const RETRY_DELAYS_MS = [400, 1200, 3000];

async function importWithRetry<T>(factory: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await factory();
    } catch (err) {
      lastError = err;
      if (!isChunkLoadError(err) || attempt === RETRY_DELAYS_MS.length) {
        break;
      }
      const delay = RETRY_DELAYS_MS[attempt];
      console.warn(
        `[lazy-retry] chunk load failed (attempt ${attempt + 1}/${RETRY_DELAYS_MS.length + 1}); retrying in ${delay}ms`,
      );
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

export function lazy<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return reactLazy(() => importWithRetry(factory));
}
