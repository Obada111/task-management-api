import type { NextFunction, Request, Response } from "express";

import {
    createTask as svcCreateTask,
    getAllTasks as svcGetAllTasks,
    getTaskById as svcGetTaskById,
    updateTask as svcUpdateTask,
    updateTaskStatus as svcUpdateTaskStatus,
    deleteTask as svcDeleteTask,
    getTaskStats as svcGetTaskStats
} from "../services/task.service";

import { isValidUuid } from "../middlewares/validate.middleware";

import {
    TASK_PRIORITIES,
    TASK_STATUSES,
    type CreateTaskInput,
    type UpdateTaskInput,
    type TaskQuery,
    type TaskStatus
} from "../types/task.types";

const VALID_SORT_FIELDS = ["createdAt", "dueDate", "priority", "title"];
const VALID_ORDERS = ["asc", "desc"];

function getUserIdOrRespond(req: Request, res: Response): string | null {
    const userId = req.user?.id;

    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });
        return null;
    }

    return userId;
}

function parseTasksQuery(req: Request): { query?: TaskQuery; error?: string } {
    const { status, priority, search, sortBy, order, page, limit } = req.query;

    if (status !== undefined && (typeof status !== "string" || !(TASK_STATUSES as readonly string[]).includes(status))) {
        return { error: "Invalid status filter" };
    }

    if (priority !== undefined && (typeof priority !== "string" || !(TASK_PRIORITIES as readonly string[]).includes(priority))) {
        return { error: "Invalid priority filter" };
    }

    if (search !== undefined && (typeof search !== "string" || search.length > 100)) {
        return { error: "Search query must be a string of at most 100 characters" };
    }

    if (sortBy !== undefined && (typeof sortBy !== "string" || !VALID_SORT_FIELDS.includes(sortBy))) {
        return { error: "Invalid sortBy field" };
    }

    if (order !== undefined && (typeof order !== "string" || !VALID_ORDERS.includes(order))) {
        return { error: "Invalid order value (use asc or desc)" };
    }

    let parsedPage: number | undefined;
    if (page !== undefined) {
        if (typeof page !== "string" || !/^\d+$/.test(page) || Number(page) < 1) {
            return { error: "page must be a positive integer" };
        }
        parsedPage = Number(page);
    }

    let parsedLimit: number | undefined;
    if (limit !== undefined) {
        if (typeof limit !== "string" || !/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100) {
            return { error: "limit must be an integer between 1 and 100" };
        }
        parsedLimit = Number(limit);
    }

    return {
        query: {
            status,
            priority,
            search,
            sortBy,
            order,
            page: parsedPage,
            limit: parsedLimit
        }
    };
}

export async function createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const input = req.body as CreateTaskInput;
        const task = await svcCreateTask(userId, input);

        res.status(201).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
}

export async function getTasks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const { query, error } = parseTasksQuery(req);

        if (error || !query) {
            res.status(400).json({
                success: false,
                message: error ?? "Invalid query parameters"
            });
            return;
        }

        const result = await svcGetAllTasks(userId, query);

        res.status(200).json({
            success: true,
            data: result.tasks,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
}

export async function getTaskById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const task = await svcGetTaskById(userId, id);

        if (!task) {
            res.status(404).json({
                success: false,
                message: "Task not found"
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
}

export async function updateTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const input = req.body as UpdateTaskInput;
        const task = await svcUpdateTask(userId, id, input);

        if (!task) {
            res.status(404).json({
                success: false,
                message: "Task not found"
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
}

export async function updateTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const status = req.body.status as TaskStatus;
        const task = await svcUpdateTaskStatus(userId, id, status);

        if (!task) {
            res.status(404).json({
                success: false,
                message: "Task not found"
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const deleted = await svcDeleteTask(userId, id);

        if (!deleted) {
            res.status(404).json({
                success: false,
                message: "Task not found"
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Task deleted successfully"
        });
    } catch (error) {
        next(error);
    }
}

export async function getTaskStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const userId = getUserIdOrRespond(req, res);
        if (!userId) {
            return;
        }

        const stats = await svcGetTaskStats(userId);

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        next(error);
    }
}
