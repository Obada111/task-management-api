import { createClient } from "redis";

// One Redis client for the whole app.
// disableOfflineQueue: when Redis is down, commands fail at once
// instead of waiting in a queue, so the API never hangs because of the cache.
export const redisClient = createClient({
    url: process.env.REDIS_URL || "redis://127.0.0.1:6379",
    disableOfflineQueue: true,
    socket: {
        connectTimeout: 2000,
        // Try again after 0.5s, 1s, 1.5s ... but never wait more than 5s
        reconnectStrategy: (retries) => Math.min((retries + 1) * 500, 5000)
    }
});

let warned = false;

// Without an "error" listener, a Redis error would crash the whole app.
redisClient.on("error", (error: Error) => {
    if (!warned) {
        console.warn(`Redis is not available (${error.message}). The API works without cache.`);
        warned = true;
    }
});

redisClient.on("ready", () => {
    console.log("Redis connected, cache is on");
    warned = false;
});

// Start connecting in the background. The server does not wait for Redis:
// if Redis is down, the API still works and reads from the file.
export function connectRedis(): void {
    redisClient.connect().catch(() => {
        // The "error" listener above already printed a warning.
    });
}

export async function closeRedis(): Promise<void> {
    if (redisClient.isOpen) {
        await redisClient.close();
    }
}
