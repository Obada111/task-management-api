import type { NextFunction, Request, Response } from "express";

import {
    createTask,
    deleteTask,
    getAllTasks,
    getTaskById,
    updateTask
} from "../services/task.service";

import { getTaskValidationError, isValidUuid } from "../middlewares/validate.middleware";

import type {
    CreateTaskInput,
    TaskPriority,
    TaskStatus,
    UpdateTaskInput
} from "../types/task.types";

interface TaskFormData {
    title: string;
    description: string;
    status: string;
    priority: string;
    dueDate: string;
}

function getFormData(req: Request): TaskFormData {
    return {
        title: typeof req.body.title === "string" ? req.body.title : "",
        description: typeof req.body.description === "string" ? req.body.description : "",
        status: typeof req.body.status === "string" ? req.body.status : "pending",
        priority: typeof req.body.priority === "string" ? req.body.priority : "medium",
        dueDate: typeof req.body.dueDate === "string" ? req.body.dueDate : ""
    };
}

function renderTaskNotFound(res: Response): void {
    res.status(404).render("error", {
        title: "Task Not Found",
        message: "The task you are looking for does not exist."
    });
}

export async function getTasksPage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const parsedPage = Number(req.query.page);
        const page = Number.isFinite(parsedPage)
            ? Math.max(1, Math.floor(parsedPage))
            : 1;

        const result = await getAllTasks({ page, limit: 10 });

        if (result.pagination.totalPages > 0 && page > result.pagination.totalPages) {
            res.redirect(302, `/tasks?page=${result.pagination.totalPages}`);
            return;
        }

        res.render("tasks/index", {
            title: "All Tasks",
            tasks: result.tasks,
            pagination: result.pagination,
            hasPreviousPage: result.pagination.page > 1,
            hasNextPage: result.pagination.page < result.pagination.totalPages,
            hasMultiplePages: result.pagination.totalPages > 1,
            previousPage: result.pagination.page - 1,
            nextPage: result.pagination.page + 1
        });
    } catch (error) {
        next(error);
    }
}

export function getNewTaskForm(_req: Request, res: Response): void {
    res.render("tasks/new", {
        title: "Create Task",
        task: {
            title: "",
            description: "",
            status: "pending",
            priority: "medium",
            dueDate: ""
        }
    });
}

export async function createTaskFromForm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const formData = getFormData(req);

        const bodyForValidation: Record<string, unknown> = {
            title: formData.title,
            description: formData.description,
            status: formData.status,
            priority: formData.priority
        };

        if (formData.dueDate !== "") {
            bodyForValidation.dueDate = formData.dueDate;
        }

        const error = getTaskValidationError(bodyForValidation, "POST");

        if (error) {
            res.status(400).render("tasks/new", {
                title: "Create Task",
                task: formData,
                error
            });
            return;
        }

        const input: CreateTaskInput = {
            title: formData.title,
            description: formData.description,
            status: formData.status as TaskStatus,
            priority: formData.priority as TaskPriority
        };

        if (formData.dueDate !== "") {
            input.dueDate = formData.dueDate;
        }

        const task = await createTask(input);

        res.redirect(303, `/tasks/${task.id}`);
    } catch (error) {
        next(error);
    }
}

export async function getTaskPage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);
        if (!isValidUuid(id)) {
            renderTaskNotFound(res);
            return;
        }

        const task = await getTaskById(id);

        if (!task) {
            renderTaskNotFound(res);
            return;
        }

        res.render("tasks/show", {
            title: task.title,
            task
        });
    } catch (error) {
        next(error);
    }
}

export async function getEditTaskForm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);
        if (!isValidUuid(id)) {
            renderTaskNotFound(res);
            return;
        }

        const task = await getTaskById(id);

        if (!task) {
            renderTaskNotFound(res);
            return;
        }

        res.render("tasks/edit", {
            title: "Edit Task",
            task
        });
    } catch (error) {
        next(error);
    }
}

export async function updateTaskFromForm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);
        if (!isValidUuid(id)) {
            renderTaskNotFound(res);
            return;
        }

        const existingTask = await getTaskById(id);

        if (!existingTask) {
            renderTaskNotFound(res);
            return;
        }

        const formData = getFormData(req);

        const bodyForValidation: Record<string, unknown> = {
            title: formData.title,
            description: formData.description,
            status: formData.status,
            priority: formData.priority,
            dueDate: formData.dueDate === "" ? null : formData.dueDate
        };

        const error = getTaskValidationError(bodyForValidation, "PUT");

        if (error) {
            res.status(400).render("tasks/edit", {
                title: "Edit Task",
                task: { ...existingTask, ...formData },
                error
            });
            return;
        }

        const input: UpdateTaskInput = {
            title: formData.title,
            description: formData.description,
            status: formData.status as TaskStatus,
            priority: formData.priority as TaskPriority,
            dueDate: formData.dueDate === "" ? null : formData.dueDate
        };

        const task = await updateTask(id, input);

        if (!task) {
            renderTaskNotFound(res);
            return;
        }

        res.redirect(303, `/tasks/${task.id}`);
    } catch (error) {
        next(error);
    }
}

export async function deleteTaskFromForm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const id = String(req.params.id);
        if (!isValidUuid(id)) {
            renderTaskNotFound(res);
            return;
        }

        const deleted = await deleteTask(id);

        if (!deleted) {
            renderTaskNotFound(res);
            return;
        }

        res.redirect(303, "/tasks");
    } catch (error) {
        next(error);
    }
}
