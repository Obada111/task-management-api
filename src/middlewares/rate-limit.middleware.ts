import type { Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

const MINUTE_MS = 60 * 1000;

function readPositiveInteger(value: string | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const LOGIN_LIMIT = readPositiveInteger(process.env.RATE_LIMIT_LOGIN_MAX, 10);
const REGISTER_LIMIT = readPositiveInteger(process.env.RATE_LIMIT_REGISTER_MAX, 5);
const TASK_LIMIT = readPositiveInteger(process.env.RATE_LIMIT_TASKS_MAX, 120);

function sendRateLimitResponse(res: Response, message: string): void {
    res.status(429).json({
        success: false,
        message
    });
}

export const loginRateLimiter = rateLimit({
    windowMs: 15 * MINUTE_MS,
    limit: LOGIN_LIMIT,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (_req: Request, res: Response) => {
        sendRateLimitResponse(res, "Too many login attempts. Please try again later.");
    }
});

export const registerRateLimiter = rateLimit({
    windowMs: 60 * MINUTE_MS,
    limit: REGISTER_LIMIT,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
        sendRateLimitResponse(res, "Too many registration attempts. Please try again later.");
    }
});

export const taskRateLimiter = rateLimit({
    windowMs: MINUTE_MS,
    limit: TASK_LIMIT,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
        sendRateLimitResponse(res, "Too many requests. Please slow down and try again shortly.");
    }
});
