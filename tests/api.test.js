// Basic API tests for the file-based version.
// Run with: npm test (it builds the project first).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// Use a temporary folder so the real data/tasks.json is not changed.
const projectRoot = path.join(__dirname, "..");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tasks-test-"));
fs.mkdirSync(path.join(tempDir, "data"));
fs.writeFileSync(path.join(tempDir, "data", "tasks.json"), "[]");
process.chdir(tempDir);

const app = require(path.join(projectRoot, "dist", "app.js")).default;

let server;
let baseUrl;

test.before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
    server.close();
    process.chdir(projectRoot);
    fs.rmSync(tempDir, { recursive: true, force: true });
});

async function request(method, url, body) {
    const response = await fetch(baseUrl + url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body)
    });
    return { status: response.status, body: await response.json() };
}

test("CRUD flow works", async () => {
    const created = await request("POST", "/api/tasks", { title: "Learn Express", priority: "high" });
    assert.equal(created.status, 201);
    const id = created.body.data.id;

    const one = await request("GET", `/api/tasks/${id}`);
    assert.equal(one.status, 200);
    assert.equal(one.body.data.title, "Learn Express");

    const updated = await request("PUT", `/api/tasks/${id}`, { title: "Learn Express 5" });
    assert.equal(updated.body.data.title, "Learn Express 5");

    const status = await request("PATCH", `/api/tasks/${id}/status`, { status: "completed" });
    assert.equal(status.body.data.status, "completed");

    const stats = await request("GET", "/api/tasks/stats");
    assert.equal(stats.body.data.byStatus.completed, 1);

    const deleted = await request("DELETE", `/api/tasks/${id}`);
    assert.equal(deleted.status, 200);

    const missing = await request("GET", `/api/tasks/${id}`);
    assert.equal(missing.status, 404);
});

test("validation errors return 400", async () => {
    const noTitle = await request("POST", "/api/tasks", { description: "no title" });
    assert.equal(noTitle.status, 400);

    const badJson = await request("POST", "/api/tasks", "{ bad json");
    assert.equal(badJson.status, 400);

    const fakeDate = await request("POST", "/api/tasks", { title: "x", dueDate: "2026-02-31" });
    assert.equal(fakeDate.status, 400);

    const realDate = await request("POST", "/api/tasks", { title: "x", dueDate: "2028-02-29" });
    assert.equal(realDate.status, 201);
});

test("parallel creates are not lost", async () => {
    const before = (await request("GET", "/api/tasks/stats")).body.data.total;
    await Promise.all(
        Array.from({ length: 20 }, (_, i) => request("POST", "/api/tasks", { title: `Task ${i}` }))
    );
    const after = (await request("GET", "/api/tasks/stats")).body.data.total;
    assert.equal(after, before + 20);
});

test("bad page and limit values are made safe", async () => {
    const result = await request("GET", "/api/tasks?page=-3&limit=1000");
    assert.equal(result.status, 200);
    assert.equal(result.body.pagination.page, 1);
    assert.equal(result.body.pagination.limit, 100);

    const notNumbers = await request("GET", "/api/tasks?page=abc&limit=abc");
    assert.equal(notNumbers.body.pagination.page, 1);
    assert.equal(notNumbers.body.pagination.limit, 10);
});
