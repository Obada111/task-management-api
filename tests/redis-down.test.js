// When Redis is not running, the API must still work (it reads the file directly).
const test = require("node:test");
const assert = require("node:assert/strict");
const { useTempDataFolder, loadDist, startApp } = require("./helpers");

// A port where nothing is listening, so Redis is "down"
process.env.REDIS_URL = "redis://127.0.0.1:6399";

const data = useTempDataFolder();
const app = loadDist("app.js").default;
const { connectRedis, closeRedis, redisClient } = loadDist("config/redis.js");

let server;
let request;

test.before(async () => {
    connectRedis();
    ({ server, request } = await startApp(app));
});

test.after(async () => {
    await closeRedis().catch(() => undefined);
    redisClient.destroy();
    server.close();
    data.cleanup();
});

test("API works and is fast when Redis is down", async () => {
    const health = await request("GET", "/health");
    assert.equal(health.body.cache, "redis not connected");

    const started = Date.now();
    const created = await request("POST", "/api/tasks", { title: "No Redis" });
    assert.equal(created.status, 201);

    const list = await request("GET", "/api/tasks");
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);

    const stats = await request("GET", "/api/tasks/stats");
    assert.equal(stats.body.data.total, 1);

    // No request waited for Redis
    assert.ok(Date.now() - started < 1000);
});
