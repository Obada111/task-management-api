// Cache tests. They need a running Redis server (REDIS_URL, default redis://127.0.0.1:6379).
// If Redis is not running, these tests are skipped.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { useTempDataFolder, loadDist, startApp } = require("./helpers");

process.env.CACHE_TTL_SECONDS = "2";

const data = useTempDataFolder();
const app = loadDist("app.js").default;
const { connectRedis, closeRedis, redisClient } = loadDist("config/redis.js");
const { clearTaskCache } = loadDist("services/cache.service.js");

let server;
let request;
let redisReady = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test.before(async () => {
    connectRedis();
    for (let i = 0; i < 20 && !redisClient.isReady; i++) {
        await sleep(100);
    }
    redisReady = redisClient.isReady;
    if (redisReady) {
        await clearTaskCache();
    }
    ({ server, request } = await startApp(app));
});

test.after(async () => {
    if (redisReady) {
        await clearTaskCache();
    }
    await closeRedis().catch(() => undefined);
    if (redisClient.isOpen) {
        redisClient.destroy();
    }
    server.close();
    data.cleanup();
});

// Change the file without the API, so we can see if an answer came from the cache.
function writeFileBehindApi(tasks) {
    fs.writeFileSync(data.dataFile, JSON.stringify(tasks));
}

test("first GET is a miss, second GET is a hit", async (t) => {
    if (!redisReady) return t.skip("Redis is not running");

    const first = await request("GET", "/api/tasks/stats");
    assert.equal(first.body.data.total, 0);
    assert.ok(await redisClient.exists("tasks:stats"), "stats saved in Redis after a miss");

    const ttl = await redisClient.ttl("tasks:stats");
    assert.ok(ttl > 0 && ttl <= 2, `TTL should be 1-2 seconds, got ${ttl}`);

    // The file now has a task, but the cache still says 0, so this answer is a cache hit
    writeFileBehindApi([{ id: "x", title: "Hidden", description: "", status: "pending",
        priority: "low", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }]);
    const second = await request("GET", "/api/tasks/stats");
    assert.equal(second.body.data.total, 0);
});

test("cached keys expire after the TTL", async (t) => {
    if (!redisReady) return t.skip("Redis is not running");

    await sleep(2500);
    assert.equal(await redisClient.exists("tasks:stats"), 0, "key removed by Redis");

    const fresh = await request("GET", "/api/tasks/stats");
    assert.equal(fresh.body.data.total, 1, "after expiry the file is read again");
});

test("create, update, status and delete clear the cache", async (t) => {
    if (!redisReady) return t.skip("Redis is not running");

    const created = await request("POST", "/api/tasks", { title: "Cache me" });
    const id = created.body.data.id;
    assert.equal(await redisClient.exists("tasks:stats"), 0, "create cleared the cache");

    await request("GET", "/api/tasks?status=pending");
    await request("GET", `/api/tasks/${id}`);
    await request("GET", "/api/tasks/stats");
    assert.ok(await redisClient.exists(`tasks:id:${id}`));

    const updated = await request("PUT", `/api/tasks/${id}`, { title: "Changed" });
    assert.equal(updated.status, 200);
    assert.equal(await redisClient.exists(`tasks:id:${id}`), 0, "update cleared the cache");
    assert.equal((await request("GET", `/api/tasks/${id}`)).body.data.title, "Changed");

    await request("GET", "/api/tasks/stats");
    await request("PATCH", `/api/tasks/${id}/status`, { status: "completed" });
    const stats = await request("GET", "/api/tasks/stats");
    assert.equal(stats.body.data.byStatus.completed, 1, "status change is visible at once");

    await request("DELETE", `/api/tasks/${id}`);
    assert.equal((await request("GET", `/api/tasks/${id}`)).status, 404, "deleted task is not served from cache");

    let keyCount = 0;
    for await (const keys of redisClient.scanIterator({ MATCH: "tasks:*" })) {
        keyCount += keys.length;
    }
    assert.equal(keyCount, 0, "no cache key is left that could be old");
});

test("different queries use different keys", async (t) => {
    if (!redisReady) return t.skip("Redis is not running");

    await request("POST", "/api/tasks", { title: "High one", priority: "high" });
    const high = await request("GET", "/api/tasks?priority=high");
    const low = await request("GET", "/api/tasks?priority=low");
    assert.equal(high.body.data.length, 1);
    assert.equal(low.body.data.length, 1); // the "Hidden" low task from the first test
    assert.notDeepEqual(high.body.data, low.body.data);
});
