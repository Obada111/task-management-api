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

import type {
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    TaskStatus
} from "../types/task.types";

const VALID_STATUSES = ["pending", "in-progress", "completed"];
const VALID_PRIORITIES = ["low", "medium", "high"];
const VALID_SORT_FIELDS = ["createdAt", "dueDate", "priority", "title"];
const VALID_ORDERS = ["asc", "desc"];

function parseTasksQuery(req: Request): { query?: TaskQuery; error?: string } {
    const { status, priority, search, sortBy, order, page, limit } = req.query;

    if (status !== undefined && (typeof status !== "string" || !VALID_STATUSES.includes(status))) {
        return { error: "Invalid status filter" };
    }

    if (priority !== undefined && (typeof priority !== "string" || !VALID_PRIORITIES.includes(priority))) {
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

export async function createTaskController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const input = req.body as CreateTaskInput;
        const task = await svcCreateTask(input);

        res.status(201).json({
            success: true,
            data: task
        });
    } catch (error) {
        next(error);
    }
}

export async function getAllTasksController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const { query, error } = parseTasksQuery(req);

        if (error || !query) {
            res.status(400).json({
                success: false,
                message: error ?? "Invalid query parameters"
            });
            return;
        }

        const result = await svcGetAllTasks(query);

        res.status(200).json({
            success: true,
            data: result.tasks,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
}

export async function getTaskByIdController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const task = await svcGetTaskById(id);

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

export async function updateTaskController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const input = req.body as UpdateTaskInput;
        const task = await svcUpdateTask(id, input);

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

export async function updateTaskStatusController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const status = req.body.status as TaskStatus;
        const task = await svcUpdateTaskStatus(id, status);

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

export async function deleteTaskController(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);

        if (!isValidUuid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
            return;
        }

        const deleted = await svcDeleteTask(id);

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

export async function getTaskStatsController(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const stats = await svcGetTaskStats();

        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        next(error);
    }
}

export const getTasks = getAllTasksController;
export const createTask = createTaskController;
export const getTaskById = getTaskByIdController;
export const updateTask = updateTaskController;
export const updateTaskStatus = updateTaskStatusController;
export const deleteTask = deleteTaskController;
export const getTaskStats = getTaskStatsController;
