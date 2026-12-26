import { redisClient } from "../config/redis";

// Every cache key of this app starts with "tasks:", so we can find and delete them together.
const KEY_PREFIX = "tasks:";

function getTtlSeconds(): number {
    const ttl = Number(process.env.CACHE_TTL_SECONDS);
    return Number.isInteger(ttl) && ttl > 0 ? ttl : 60;
}

function logCache(message: string): void {
    if (process.env.NODE_ENV === "development") {
        console.log(`[cache] ${message}`);
    }
}

export function cacheKey(...parts: string[]): string {
    return KEY_PREFIX + parts.join(":");
}

// Returns the cached value, or null when the key is missing or Redis is down.
export async function getCache<T>(key: string): Promise<T | null> {
    if (!redisClient.isReady) {
        return null;
    }

    try {
        const value = await redisClient.get(key);
        logCache(`${value === null ? "MISS" : "HIT "} ${key}`);
        return value === null ? null : (JSON.parse(value) as T);
    } catch {
        return null;
    }
}

// Saves a value with a TTL (time to live). Redis deletes it by itself when the TTL ends.
export async function setCache(key: string, value: unknown): Promise<void> {
    if (!redisClient.isReady) {
        return;
    }

    try {
        await redisClient.set(key, JSON.stringify(value), { EX: getTtlSeconds() });
    } catch {
        // A cache error must never break the request.
    }
}

// Deletes all task keys. Called after every create, update and delete,
// so nobody gets old data from the cache.
export async function clearTaskCache(): Promise<void> {
    if (!redisClient.isReady) {
        return;
    }

    try {
        // SCAN goes through the keys step by step. KEYS would block Redis on a big database.
        for await (const keys of redisClient.scanIterator({ MATCH: `${KEY_PREFIX}*`, COUNT: 100 })) {
            if (keys.length > 0) {
                await redisClient.del(keys);
            }
        }
        logCache("CLEAR tasks:*");
    } catch {
        // If this fails, the TTL still removes old keys later.
    }
}

// If Redis was down while tasks changed, the keys saved before that are old now.
// So every time Redis (re)connects, we start with an empty task cache.
redisClient.on("ready", () => {
    void clearTaskCache();
});
