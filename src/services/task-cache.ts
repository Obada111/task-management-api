import type {
    TaskListResult,
    TaskStats
} from "../types/task.types";

interface CacheEntry<T> {
    value: T;
    expiresAt: number;
}

const CACHE_TTL_MS = 30_000;
const taskListCache = new Map<string, CacheEntry<TaskListResult>>();
const taskStatsCache = new Map<string, CacheEntry<TaskStats>>();

function getCachedValue<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string
): T | undefined {
    const entry = cache.get(key);
    if (!entry) {
        return undefined;
    }

    if (entry.expiresAt <= Date.now()) {
        cache.delete(key);
        return undefined;
    }

    return entry.value;
}

function setCachedValue<T>(
    cache: Map<string, CacheEntry<T>>,
    key: string,
    value: T
): void {
    cache.set(key, {
        value,
        expiresAt: Date.now() + CACHE_TTL_MS
    });
}

export function getCachedTaskList(key: string): TaskListResult | undefined {
    return getCachedValue(taskListCache, key);
}

export function setCachedTaskList(
    key: string,
    value: TaskListResult
): void {
    setCachedValue(taskListCache, key, value);
}

export function getCachedTaskStats(userId: string): TaskStats | undefined {
    return getCachedValue(taskStatsCache, userId);
}

export function setCachedTaskStats(
    userId: string,
    value: TaskStats
): void {
    setCachedValue(taskStatsCache, userId, value);
}

export function clearTaskCacheForUser(userId: string): void {
    const userCachePrefix = `${userId}:`;

    for (const key of taskListCache.keys()) {
        if (key.startsWith(userCachePrefix)) {
            taskListCache.delete(key);
        }
    }

    taskStatsCache.delete(userId);
}
