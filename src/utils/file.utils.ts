import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Task } from "../types/task.types";

const filePath = join(process.cwd(), "data", "tasks.json");

// Write operations run one after another, so two requests can not
// read the same file and overwrite each other's changes.
let lockQueue: Promise<void> = Promise.resolve();

export function withTasksLock<T>(operation: () => Promise<T>): Promise<T> {
    const run = lockQueue.then(operation, operation);
    lockQueue = run.then(() => undefined, () => undefined);
    return run;
}

export async function readTasks(): Promise<Task[]> {
    const data = await readFile(filePath, "utf-8");

    if (data.trim() === "") {
        return [];
    }

    return JSON.parse(data);
}

// Write to a temporary file first, then rename it. If the process stops
// in the middle, tasks.json is never left half written.
export async function writeTasks(tasks: Task[]): Promise<void> {
    const tempFilePath = `${filePath}.tmp`;

    try {
        await writeFile(tempFilePath, JSON.stringify(tasks, null, 2), "utf-8");
        await rename(tempFilePath, filePath);
    } catch (error) {
        await unlink(tempFilePath).catch(() => undefined);
        throw error;
    }
}
