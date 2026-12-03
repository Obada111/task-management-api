import { AppDataSource } from "../data-source";
import { TaskEntity } from "../entities/Task";
import type {
    Task,
    CreateTaskInput,
    UpdateTaskInput,
    TaskQuery,
    TaskListResult,
    TaskStats
} from "../types/task.types";

const MAX_LIMIT = 100;

function toTask(entity: TaskEntity): Task {
    return {
        id: entity.id,
        title: entity.title,
        description: entity.description,
        status: entity.status,
        priority: entity.priority,
        ...(entity.dueDate ? { dueDate: entity.dueDate } : {}),
        createdAt: entity.createdAt.toISOString(),
        updatedAt: entity.updatedAt.toISOString()
    };
}

export async function getAllTasks(userId: string, query: TaskQuery): Promise<TaskListResult> {
    const repository = AppDataSource.getRepository(TaskEntity);

    const rawPage = query.page;
    const page = rawPage !== undefined && Number.isFinite(rawPage)
        ? Math.max(1, Math.floor(rawPage))
        : 1;

    const rawLimit = query.limit;
    const limit = rawLimit !== undefined && Number.isFinite(rawLimit)
        ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(rawLimit)))
        : 10;

    const sortBy = query.sortBy || "createdAt";
    const order = query.order === "asc" ? "ASC" : "DESC";

    const queryBuilder = repository.createQueryBuilder("task");

    queryBuilder.where("task.userId = :userId", { userId });

    if (query.status) {
        queryBuilder.andWhere("task.status = :status", {
            status: query.status
        });
    }

    if (query.priority) {
        queryBuilder.andWhere("task.priority = :priority", {
            priority: query.priority
        });
    }

    const trimmedSearch = query.search?.trim();
    if (trimmedSearch) {
        const escapedSearch = trimmedSearch.toLowerCase().replace(/[\\%_]/g, "\\$&");
        queryBuilder.andWhere(
            "(LOWER(task.title) LIKE :search ESCAPE '\\\\' OR LOWER(task.description) LIKE :search ESCAPE '\\\\')",
            { search: `%${escapedSearch}%` }
        );
    }

    if (sortBy === "priority") {
        queryBuilder.orderBy(
            "CASE task.priority WHEN 'high' THEN 3 WHEN 'medium' THEN 2 WHEN 'low' THEN 1 ELSE 0 END",
            order
        );
    } else if (sortBy === "title") {
        queryBuilder.orderBy("task.title", order);
    } else if (sortBy === "dueDate") {
        queryBuilder.orderBy("task.dueDate IS NULL", "ASC");
        queryBuilder.addOrderBy("task.dueDate", order);
    } else {
        queryBuilder.orderBy("task.createdAt", order);
    }

    queryBuilder.addOrderBy("task.id", "ASC");
    queryBuilder.skip((page - 1) * limit).take(limit);

    const [entities, total] = await queryBuilder.getManyAndCount();

    return {
        tasks: entities.map(toTask),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

export async function getTaskById(userId: string, id: string): Promise<Task | null> {
    const repository = AppDataSource.getRepository(TaskEntity);

    const task = await repository.findOneBy({ id, userId });

    return task ? toTask(task) : null;
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<Task> {
    const repository = AppDataSource.getRepository(TaskEntity);

    const task = repository.create({
        title: input.title.trim(),
        description: input.description?.trim() ?? "",
        status: input.status ?? "pending",
        priority: input.priority ?? "medium",
        dueDate: input.dueDate ?? null,
        userId
    });

    const savedTask = await repository.save(task);

    return toTask(savedTask);
}

export async function updateTask(
    userId: string,
    id: string,
    input: UpdateTaskInput
): Promise<Task | null> {
    const repository = AppDataSource.getRepository(TaskEntity);
    const task = await repository.findOneBy({ id, userId });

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
        task.dueDate = input.dueDate;
    }

    const savedTask = await repository.save(task);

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
    const repository = AppDataSource.getRepository(TaskEntity);

    const result = await repository.delete({ id, userId });

    return (result.affected ?? 0) > 0;
}

export async function getTaskStats(userId: string): Promise<TaskStats> {
    const repository = AppDataSource.getRepository(TaskEntity);

    const [total, statusRows, priorityRows] = await Promise.all([
        repository.count({ where: { userId } }),
        repository
            .createQueryBuilder("task")
            .select("task.status", "status")
            .addSelect("COUNT(*)", "count")
            .where("task.userId = :userId", { userId })
            .groupBy("task.status")
            .getRawMany<{ status: Task["status"]; count: string }>(),
        repository
            .createQueryBuilder("task")
            .select("task.priority", "priority")
            .addSelect("COUNT(*)", "count")
            .where("task.userId = :userId", { userId })
            .groupBy("task.priority")
            .getRawMany<{ priority: Task["priority"]; count: string }>()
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
        stats.byStatus[row.status] = Number(row.count);
    }

    for (const row of priorityRows) {
        stats.byPriority[row.priority] = Number(row.count);
    }

    return stats;
}
