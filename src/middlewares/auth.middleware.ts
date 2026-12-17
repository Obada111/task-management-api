import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { getJwtSecret } from "../config/jwt";
import { UserModel } from "../entities/User";

export interface AuthUser {
    id: string;
    email: string;
    name?: string;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

export const AUTH_COOKIE_NAME = "taskManagerToken";

const AUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/"
};

function parseCookies(header: string | undefined): Record<string, string> {
    const cookies: Record<string, string> = {};

    if (!header) {
        return cookies;
    }

    for (const part of header.split(";")) {
        const separator = part.indexOf("=");
        if (separator === -1) {
            continue;
        }

        const name = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        if (!name) {
            continue;
        }

        try {
            cookies[name] = decodeURIComponent(value);
        } catch {
            cookies[name] = value;
        }
    }

    return cookies;
}

function getBearerToken(req: Request): string | null {
    const match = req.headers.authorization?.match(/^Bearer\s+(.+)$/i);
    const token = match?.[1]?.trim();
    return token || null;
}

function getCookieToken(req: Request): string | null {
    const token = parseCookies(req.headers.cookie)[AUTH_COOKIE_NAME]?.trim();
    return token || null;
}

function verifyAuthToken(token: string): AuthUser | null {
    try {
        const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });

        if (typeof decoded === "string" || typeof decoded.sub !== "string") {
            return null;
        }

        return {
            id: decoded.sub,
            email: typeof decoded.email === "string" ? decoded.email : "",
            name: typeof decoded.name === "string" ? decoded.name : undefined
        };
    } catch {
        return null;
    }
}

export function setAuthCookie(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
}

export function clearAuthCookie(res: Response): void {
    res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);
}

export function getSafeNextPath(value: unknown): string | null {
    if (typeof value !== "string") {
        return null;
    }

    if (value !== "/tasks" && !value.startsWith("/tasks?") && !value.startsWith("/tasks/")) {
        return null;
    }

    if (value.includes("\\") || value.includes("\r") || value.includes("\n") || value.includes("..")) {
        return null;
    }

    return value;
}

async function findExistingAuthUser(authUser: AuthUser): Promise<AuthUser | null> {
    const user = await UserModel.findOne({ id: authUser.id }).exec();

    if (!user) {
        return null;
    }

    return {
        id: user.id,
        email: user.email,
        name: user.name
    };
}

function redirectToLogin(req: Request, res: Response): void {
    const nextPath = req.method === "GET" || req.method === "HEAD"
        ? getSafeNextPath(req.originalUrl)
        : null;
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    const status = req.method === "GET" || req.method === "HEAD" ? 302 : 303;

    res.redirect(status, `/login${query}`);
}

export function attachAuthUser(req: Request, res: Response, next: NextFunction): void {
    const bearerToken = getBearerToken(req);
    const token = bearerToken ?? getCookieToken(req);

    if (token) {
        const user = verifyAuthToken(token);
        if (user) {
            req.user = user;
            res.locals.currentUser = user;
        } else if (!bearerToken) {
            clearAuthCookie(res);
        }
    }

    next();
}

export async function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    const bearerToken = getBearerToken(req);
    const token = bearerToken ?? getCookieToken(req);

    if (!token) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });
        return;
    }

    const authUser = verifyAuthToken(token);
    if (!authUser) {
        if (!bearerToken) {
            clearAuthCookie(res);
        }

        res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
        return;
    }

    try {
        const user = await findExistingAuthUser(authUser);
        if (!user) {
            if (!bearerToken) {
                clearAuthCookie(res);
            }

            res.status(401).json({
                success: false,
                message: "Invalid or expired token"
            });
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
}

export async function requireWebAuth(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    if (!req.user) {
        redirectToLogin(req, res);
        return;
    }

    try {
        const user = await findExistingAuthUser(req.user);
        if (!user) {
            clearAuthCookie(res);
            req.user = undefined;
            res.locals.currentUser = undefined;
            redirectToLogin(req, res);
            return;
        }

        req.user = user;
        res.locals.currentUser = user;
        next();
    } catch (error) {
        next(error);
    }
}
