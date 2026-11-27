// ========================================
// REDIS CONNECTION MANAGER
// ========================================
//
// Production-grade Redis connection with graceful fallback
// - Primary: Redis for distributed atomic operations
// - Fallback: In-memory Map for development/testing
// - Auto-reconnect on connection loss
// - Health checks and monitoring
//
// ========================================

import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;
let isConnecting = false;
let connectionAttempts = 0;
let quotaBlocked = false; // set true when Upstash returns "max requests limit exceeded" — stops further reconnect attempts for the lifetime of the process
const MAX_RECONNECT_ATTEMPTS = 5;

/**
 * True when Upstash quota has been hit this process. Other modules can
 * check this BEFORE attempting to open their own Redis connection so we
 * don't burn additional cycles on a budget that's already exhausted.
 */
export function isRedisQuotaBlocked(): boolean {
  return quotaBlocked;
}

/**
 * Initialize Redis connection
 * Returns true if connected successfully, false if using fallback
 */
export async function initializeRedis(): Promise<boolean> {
  const redisUrl = process.env.REDIS_URL;

  if (process.env.DISABLE_REDIS === '1' || process.env.DISABLE_REDIS === 'true') {
    console.log('📦 DISABLE_REDIS=1 — using in-memory fallback (Redis intentionally disabled)');
    quotaBlocked = true; // route other consumers around Redis too
    return false;
  }

  if (!redisUrl) {
    console.log('📦 REDIS_URL not configured - using in-memory fallback');
    return false;
  }

  if (isConnecting) {
    console.log('⏳ Redis connection already in progress');
    return false;
  }
  
  try {
    isConnecting = true;
    connectionAttempts++;
    
    redisClient = createClient({
      url: redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          // Once we've seen a quota error, stop trying — every retry just
          // burns more (failed) Upstash requests against the same cap.
          if (quotaBlocked) return false;
          if (retries > MAX_RECONNECT_ATTEMPTS) {
            console.error(`❌ Redis reconnection failed after ${MAX_RECONNECT_ATTEMPTS} attempts`);
            return false; // Stop reconnecting
          }

          // Exponential backoff: 50ms, 100ms, 200ms, 400ms, 800ms
          const delay = Math.min(50 * Math.pow(2, retries), 5000);
          console.log(`🔄 Redis reconnecting in ${delay}ms (attempt ${retries + 1}/${MAX_RECONNECT_ATTEMPTS})`);
          return delay;
        }
      }
    });

    let quotaWarned = false;
    // Event handlers
    redisClient.on('error', (err) => {
      const msg = err?.message || String(err);
      if (/max requests limit exceeded/i.test(msg)) {
        if (!quotaWarned) {
          quotaWarned = true;
          console.warn('⚠️  Redis quota exhausted (Upstash monthly cap) — disabling Redis for the rest of this process. Rate-limits and caches fall back to in-memory. Cap resets at the start of the next month.');
        }
        quotaBlocked = true;
        // Disconnect to stop the reconnect-then-immediately-fail loop.
        // .disconnect() is sync-fire-and-forget; safe to call from handler.
        try { redisClient?.disconnect(); } catch {}
        redisClient = null;
      } else {
        console.error('❌ Redis error:', msg);
      }
    });
    
    redisClient.on('connect', () => {
      console.log('🔗 Redis connecting...');
    });
    
    redisClient.on('ready', () => {
      console.log('✅ Redis connected and ready');
      connectionAttempts = 0; // Reset counter on successful connection
    });
    
    redisClient.on('reconnecting', () => {
      console.log('🔄 Redis reconnecting...');
    });
    
    redisClient.on('end', () => {
      console.log('⚠️  Redis connection closed');
    });
    
    await redisClient.connect();
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to connect to Redis: ${error.message}`);
    redisClient = null;
    return false;
  } finally {
    isConnecting = false;
  }
}

/**
 * Get Redis client instance
 * Returns null if not connected (use fallback logic)
 */
export function getRedis(): RedisClientType | null {
  return redisClient?.isReady ? redisClient : null;
}

/**
 * Check if Redis is available
 */
export function isRedisAvailable(): boolean {
  return redisClient?.isReady ?? false;
}

/**
 * Close Redis connection gracefully
 */
export async function closeRedis(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit();
      console.log('✅ Redis connection closed gracefully');
    } catch (error: any) {
      console.error(`❌ Error closing Redis: ${error.message}`);
      await redisClient.disconnect();
    } finally {
      redisClient = null;
    }
  }
}

/**
 * Execute Redis command with automatic fallback
 * Returns result if successful, null if fallback needed
 */
export async function executeRedis<T>(
  operation: (client: RedisClientType) => Promise<T>
): Promise<T | null> {
  const client = getRedis();
  
  if (!client) {
    return null; // Caller should use fallback logic
  }
  
  try {
    return await operation(client);
  } catch (error: any) {
    console.error(`❌ Redis operation failed: ${error.message}`);
    return null; // Fallback to in-memory
  }
}

/**
 * Health check for Redis connection
 */
export async function redisHealthCheck(): Promise<{
  connected: boolean;
  latency?: number;
  error?: string;
}> {
  const client = getRedis();
  
  if (!client) {
    return {
      connected: false,
      error: 'Redis client not initialized'
    };
  }
  
  try {
    const start = Date.now();
    await client.ping();
    const latency = Date.now() - start;
    
    return {
      connected: true,
      latency
    };
  } catch (error: any) {
    return {
      connected: false,
      error: error.message
    };
  }
}
