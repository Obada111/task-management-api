import { v4 as uuidv4 } from "uuid";
import { readTasks, writeTasks, withTasksLock } from "../utils/file.utils";
import { cacheKey, getCache, setCache, clearTaskCache } from "./cache.service";
import type {
    Task,
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    TaskListResult,
    TaskStats
} from "../types/task.types";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const priorityOrder: Record<Task["priority"], number> = {
    low: 1,
    medium: 2,
    high: 3
};

function compareTasks(a: Task, b: Task, sortBy: string): number {
    if (sortBy === "priority") {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    }

    if (sortBy === "title") {
        return a.title.localeCompare(b.title);
    }

    if (sortBy === "dueDate") {
        if (!a.dueDate && !b.dueDate) {
            return 0;
        }
        if (!a.dueDate) {
            return 1;
        }
        if (!b.dueDate) {
            return -1;
        }
        return a.dueDate.localeCompare(b.dueDate);
    }

    return a.createdAt.localeCompare(b.createdAt);
}

export async function getAllTasks(query: TaskQuery): Promise<TaskListResult> {
    // page and limit come from the URL, so NaN, 0 or negative values are possible
    const page = Number.isFinite(query.page) ? Math.max(1, Math.floor(query.page!)) : 1;
    const limit = Number.isFinite(query.limit)
        ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(query.limit!)))
        : DEFAULT_LIMIT;
    const sortBy = query.sortBy || "createdAt";
    const order = query.order || "desc";

    // Each different query gets its own cache key
    const key = cacheKey("list", JSON.stringify({
        status: query.status ?? null,
        priority: query.priority ?? null,
        search: query.search ?? null,
        sortBy,
        order,
        page,
        limit
    }));

    const cached = await getCache<TaskListResult>(key);
    if (cached) {
        return cached;
    }

    const tasks = await readTasks();

    let result = [...tasks];

    if (query.status) {
        result = result.filter((task) => task.status === query.status);
    }

    if (query.priority) {
        result = result.filter((task) => task.priority === query.priority);
    }

    if (query.search) {
        const search = query.search.toLowerCase();
        result = result.filter((task) =>
            task.title.toLowerCase().includes(search) ||
            (task.description ?? "").toLowerCase().includes(search)
        );
    }

    result.sort((a, b) => {
        const value = compareTasks(a, b, sortBy);
        return order === "asc" ? value : -value;
    });

    const total = result.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    const listResult: TaskListResult = {
        tasks: result.slice(start, start + limit),
        pagination: { page, limit, total, totalPages }
    };

    await setCache(key, listResult);

    return listResult;
}

export async function getTaskById(id: string): Promise<Task | null> {
    const key = cacheKey("id", id);

    const cached = await getCache<Task>(key);
    if (cached) {
        return cached;
    }

    const tasks = await readTasks();
    const task = tasks.find((item) => item.id === id) ?? null;

    // Only real tasks are cached. A wrong id always goes to the file.
    if (task) {
        await setCache(key, task);
    }

    return task;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
    return withTasksLock(async () => {
        const tasks = await readTasks();

        const now = new Date().toISOString();

        const newTask: Task = {
            id: uuidv4(),
            title: input.title.trim(),
            description: input.description?.trim() ?? "",
            status: input.status ?? "pending",
            priority: input.priority ?? "medium",
            ...(input.dueDate ? { dueDate: input.dueDate } : {}),
            createdAt: now,
            updatedAt: now
        };

        tasks.push(newTask);

        await writeTasks(tasks);
        await clearTaskCache();

        return newTask;
    });
}

export async function updateTask(
    id: string,
    input: UpdateTaskInput
): Promise<Task | null> {
    return withTasksLock(async () => {
        const tasks = await readTasks();

        const task = tasks.find((item) => item.id === id);

        if (!task) {
            return null;
        }

        if (input.title !== undefined) {
            task.title = input.title.trim();
        }

        if (input.description !== undefined) {
            task.description = input.description.trim();
        }

        if (input.status !== undefined) {
            task.status = input.status;
        }

        if (input.priority !== undefined) {
            task.priority = input.priority;
        }

        if (input.dueDate !== undefined) {
            if (input.dueDate === null) {
                delete task.dueDate;
            } else {
                task.dueDate = input.dueDate;
            }
        }

        task.updatedAt = new Date().toISOString();

        await writeTasks(tasks);
        await clearTaskCache();

        return task;
    });
}

export async function updateTaskStatus(
    id: string,
    status: Task["status"]
): Promise<Task | null> {
    return updateTask(id, { status });
}

export async function deleteTask(id: string): Promise<boolean> {
    return withTasksLock(async () => {
        const tasks = await readTasks();

        const index = tasks.findIndex((item) => item.id === id);

        if (index === -1) {
            return false;
        }

        tasks.splice(index, 1);

        await writeTasks(tasks);
        await clearTaskCache();

        return true;
    });
}

export async function getTaskStats(): Promise<TaskStats> {
    const key = cacheKey("stats");

    const cached = await getCache<TaskStats>(key);
    if (cached) {
        return cached;
    }

    const tasks = await readTasks();

    const stats: TaskStats = {
        total: tasks.length,
        byStatus: {
            pending: 0,
            "in-progress": 0,
            completed: 0
        },
        byPriority: {
            low: 0,
            medium: 0,
            high: 0
        }
    };

    for (const task of tasks) {
        stats.byStatus[task.status] += 1;
        stats.byPriority[task.priority] += 1;
    }

    await setCache(key, stats);

    return stats;
}
