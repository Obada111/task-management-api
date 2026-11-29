import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Task } from "../types/task.types";

const filePath = join(process.cwd(), "data", "tasks.json");

let lockQueue: Promise<void> = Promise.resolve();

/**
 * Serializes read-modify-write operations on tasks.json within this process
 * so concurrent mutations cannot overwrite each other.
 */
export function withTasksLock<T>(operation: () => Promise<T>): Promise<T> {
    const run = lockQueue.then(operation, operation);
    lockQueue = run.then(
        () => undefined,
        () => undefined
    );
    return run;
}

export async function readTasks(): Promise<Task[]> {
    const data = await readFile(filePath, "utf-8");

    if (data.trim() === "") {
        return [];
    }

    return JSON.parse(data);
}

export async function writeTasks(tasks: Task[]): Promise<void> {
    const tempFilePath = `${filePath}.tmp`;
    const serialized = JSON.stringify(tasks, null, 2);

    try {
        await writeFile(tempFilePath, serialized, "utf-8");
        await rename(tempFilePath, filePath);
    } catch (error) {
        await unlink(tempFilePath).catch(() => undefined);
        throw error;
    }
}