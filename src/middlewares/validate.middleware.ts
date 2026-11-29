import type { Request, Response, NextFunction } from "express";

export function getTaskValidationError(body: unknown, method: string): string | null {
    if (!body || typeof body !== "object") {
        return "Request body is required";
    }

    const data = body as Record<string, unknown>;
    const { title, description, status, priority, dueDate } = data;

    if (method === "POST" && title === undefined) {
        return "Title is required";
    }

    if (method === "PATCH" && status === undefined) {
        return "Status is required";
    }

    if (method === "PUT" && Object.keys(data).length === 0) {
        return "Send at least one field to update";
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
        if (typeof status !== "string" || !["pending", "in-progress", "completed"].includes(status)) {
            return "Invalid status";
        }
    }

    if (priority !== undefined) {
        if (typeof priority !== "string" || !["low", "medium", "high"].includes(priority)) {
            return "Invalid priority";
        }
    }

    if (dueDate !== undefined && dueDate !== null) {
        if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || isNaN(Date.parse(dueDate))) {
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
