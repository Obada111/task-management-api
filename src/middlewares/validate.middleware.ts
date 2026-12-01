import type { Request, Response, NextFunction } from "express";
import { TASK_PRIORITIES, TASK_STATUSES } from "../types/task.types";

const ALLOWED_TASK_FIELDS = [
    "title",
    "description",
    "status",
    "priority",
    "dueDate"
] as const;

const ALLOWED_PATCH_FIELDS = ["status"] as const;

function isValidCalendarDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

export function isValidUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function getTaskValidationError(body: unknown, method: string): string | null {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return "Request body must be a JSON object";
    }

    const data = body as Record<string, unknown>;
    const allowedFields: readonly string[] = method === "PATCH"
        ? ALLOWED_PATCH_FIELDS
        : ALLOWED_TASK_FIELDS;

    for (const key of Object.keys(data)) {
        if (!allowedFields.includes(key)) {
            return `Unknown field: ${key}`;
        }
    }

    const { title, description, status, priority, dueDate } = data;

    if (method === "POST" && title === undefined) {
        return "Title is required";
    }

    if (method === "PATCH" && status === undefined) {
        return "Status is required";
    }

    if (method === "PUT") {
        const hasAllowedField = ALLOWED_TASK_FIELDS.some(
            (field) => data[field] !== undefined
        );

        if (!hasAllowedField) {
            return "Send at least one valid field to update";
        }
    }

    if (title !== undefined) {
        if (typeof title !== "string" || title.trim() === "") {
            return "Title must be a non-empty text";
        }
        if (title.length > 120) {
            return "Title must be at most 120 characters";
        }
    }

    if (description !== undefined) {
        if (typeof description !== "string" || description.length > 1000) {
            return "Description must be a text of at most 1000 characters";
        }
    }

    if (status !== undefined) {
        if (typeof status !== "string" || !(TASK_STATUSES as readonly string[]).includes(status)) {
            return "Invalid status";
        }
    }

    if (priority !== undefined) {
        if (typeof priority !== "string" || !(TASK_PRIORITIES as readonly string[]).includes(priority)) {
            return "Invalid priority";
        }
    }

    if (dueDate !== undefined && dueDate !== null) {
        if (typeof dueDate !== "string" || !isValidCalendarDate(dueDate)) {
            return "dueDate must be a valid date like 2026-12-31";
        }
    }

    return null;
}

export function validateTask(req: Request, res: Response, next: NextFunction) {
    const error = getTaskValidationError(req.body, req.method);

    if (error) {
        res.status(400).json({ success: false, message: error });
        return;
    }

    next();
}
