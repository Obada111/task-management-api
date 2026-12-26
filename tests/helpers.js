// Shared test setup: a temporary data folder and a running app on a free port.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const projectRoot = path.join(__dirname, "..");

function useTempDataFolder() {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tasks-test-"));
    fs.mkdirSync(path.join(tempDir, "data"));
    fs.writeFileSync(path.join(tempDir, "data", "tasks.json"), "[]");
    process.chdir(tempDir);

    return {
        dataFile: path.join(tempDir, "data", "tasks.json"),
        cleanup() {
            process.chdir(projectRoot);
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    };
}

function loadDist(file) {
    return require(path.join(projectRoot, "dist", file));
}

async function startApp(app) {
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function request(method, url, body) {
        const response = await fetch(baseUrl + url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body)
        });
        return { status: response.status, body: await response.json() };
    }

    return { server, request };
}

module.exports = { useTempDataFolder, loadDist, startApp };
