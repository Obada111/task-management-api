import { Types } from 'mongoose';

import { TaskModel, type TaskRecord } from '../entities/Task';
import {
    clearTaskCacheForUser,
    getCachedTaskList,
    getCachedTaskStats,
    setCachedTaskList,
    setCachedTaskStats
} from './task-cache';
import type {
    Task,
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    TaskListResult,
    TaskStats
} from "../types/task.types";

const MAX_LIMIT = 100;

type TaskDocumentData = TaskRecord & { _id: Types.ObjectId };

function toTask(document: TaskDocumentData): Task {
    return {
        id: document.id,
        title: document.title,
        description: document.description,
        status: document.status,
        priority: document.priority,
        ...(document.dueDate
            ? { dueDate: document.dueDate.toISOString().slice(0, 10) }
            : {}),
        createdAt: document.createdAt.toISOString(),
        updatedAt: document.updatedAt.toISOString()
    };
}

export async function getAllTasks(
    userId: string,
    query: TaskQuery
): Promise<TaskListResult> {
    const rawPage = query.page;
    const page = rawPage !== undefined && Number.isFinite(rawPage)
        ? Math.max(1, Math.floor(rawPage))
        : 1;

    const rawLimit = query.limit;
    const limit = rawLimit !== undefined && Number.isFinite(rawLimit)
        ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(rawLimit)))
        : 10;

    const sortBy = query.sortBy || "createdAt";
    const direction = query.order === "asc" ? 1 : -1;
    const normalizedQuery = {
        status: query.status,
        priority: query.priority,
        search: query.search?.trim(),
        sortBy,
        order: direction === 1 ? "asc" : "desc",
        page,
        limit
    };
    const cacheKey = `${userId}:${JSON.stringify(normalizedQuery)}`;
    const cachedResult = getCachedTaskList(cacheKey);
    if (cachedResult) {
        return cachedResult;
    }

    const trimmedSearch = query.search?.trim();
    const escapedSearch = trimmedSearch?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchExpression = escapedSearch
        ? new RegExp(escapedSearch, 'i')
        : undefined;
    const filter = {
        userId,
        ...(query.status ? { status: query.status as Task["status"] } : {}),
        ...(query.priority ? { priority: query.priority as Task["priority"] } : {}),
        ...(searchExpression
            ? {
                $or: [
                    { title: searchExpression },
                    { description: searchExpression }
                ]
            }
            : {})
    };

    const skip = (page - 1) * limit;
    const total = await TaskModel.countDocuments(filter);
    let documents: TaskDocumentData[];

    if (sortBy === 'priority') {
        documents = await TaskModel.aggregate<TaskDocumentData>([
            { $match: filter },
            {
                $addFields: {
                    priorityOrder: {
                        $switch: {
                            branches: [
                                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                                { case: { $eq: ['$priority', 'low'] }, then: 1 }
                            ],
                            default: 0
                        }
                    }
                }
            },
            { $sort: { priorityOrder: direction, id: 1 } },
            { $skip: skip },
            { $limit: limit },
            { $project: { priorityOrder: 0 } }
        ]);
    } else if (sortBy === 'dueDate') {
        documents = await TaskModel.aggregate<TaskDocumentData>([
            { $match: filter },
            {
                $addFields: {
                    dueDateMissing: { $eq: ['$dueDate', null] }
                }
            },
            { $sort: { dueDateMissing: 1, dueDate: direction, id: 1 } },
            { $skip: skip },
            { $limit: limit },
            { $project: { dueDateMissing: 0 } }
        ]);
    } else {
        documents = await TaskModel.find(filter)
            .sort({ [sortBy]: direction, id: 1 })
            .skip(skip)
            .limit(limit)
            .exec();
    }

    const result = {
        tasks: documents.map(toTask),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };

    setCachedTaskList(cacheKey, result);
    return result;
}

export async function getTaskById(
    userId: string,
    id: string
): Promise<Task | null> {
    const task = await TaskModel.findOne({ id, userId }).exec();

    return task ? toTask(task) : null;
}

export async function createTask(
    userId: string,
    input: CreateTaskInput
): Promise<Task> {
    const task = await TaskModel.create({
        userId,
        title: input.title.trim(),
        description: input.description?.trim() ?? "",
        status: input.status ?? "pending",
        priority: input.priority ?? "medium",
        dueDate: input.dueDate
            ? new Date(`${input.dueDate}T00:00:00.000Z`)
            : null,
    });

    clearTaskCacheForUser(userId);
    return toTask(task);
}

export async function updateTask(
    userId: string,
    id: string,
    input: UpdateTaskInput
): Promise<Task | null> {
    const task = await TaskModel.findOne({ id, userId }).exec();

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
        task.dueDate = input.dueDate
            ? new Date(`${input.dueDate}T00:00:00.000Z`)
            : null;
    }

    const savedTask = await task.save();

    clearTaskCacheForUser(userId);
    return toTask(savedTask);
}

export async function updateTaskStatus(
    userId: string,
    id: string,
    status: Task["status"]
): Promise<Task | null> {
    return updateTask(userId, id, { status });
}

export async function deleteTask(userId: string, id: string): Promise<boolean> {
    const result = await TaskModel.deleteOne({ id, userId }).exec();

    if (result.deletedCount > 0) {
        clearTaskCacheForUser(userId);
        return true;
    }

    return false;
}

export async function getTaskStats(userId: string): Promise<TaskStats> {
    const cachedStats = getCachedTaskStats(userId);
    if (cachedStats) {
        return cachedStats;
    }

    const [total, statusRows, priorityRows] = await Promise.all([
        TaskModel.countDocuments({ userId }),
        TaskModel.aggregate<{ _id: Task["status"]; count: number }>([
            { $match: { userId } },
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]),
        TaskModel.aggregate<{ _id: Task["priority"]; count: number }>([
            { $match: { userId } },
            { $group: { _id: '$priority', count: { $sum: 1 } } }
        ])
    ]);

    const stats: TaskStats = {
        total,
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

    for (const row of statusRows) {
        stats.byStatus[row._id] = row.count;
    }

    for (const row of priorityRows) {
        stats.byPriority[row._id] = row.count;
    }

    setCachedTaskStats(userId, stats);
    return stats;
}
