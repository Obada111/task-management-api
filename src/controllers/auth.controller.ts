import type { NextFunction, Request, Response } from "express";

import { clearAuthCookie, setAuthCookie } from "../middlewares/auth.middleware";
import { loginUser, registerUser } from "../services/auth.service";
import {
    getEmailValidationError,
    getPasswordValidationError,
    normalizeEmail
} from "../validation/auth.validation";

function getRequestBody(req: Request, res: Response): Record<string, unknown> | null {
    const body: unknown = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        res.status(400).json({
            message: "Request body must be a JSON object"
        });
        return null;
    }

    return body as Record<string, unknown>;
}

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const body = getRequestBody(req, res);
        if (!body) {
            return;
        }

        const { name, email, password } = body;
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            name.length === 0 ||
            email.length === 0 ||
            password.length === 0
        ) {
            res.status(400).json({
                message: "name, email, and password are required"
            });
            return;
        }

        const normalizedName = name.trim();
        const normalizedEmail = normalizeEmail(email);
        if (normalizedName.length === 0 || normalizedEmail.length === 0) {
            res.status(400).json({
                message: "name, email, and password are required"
            });
            return;
        }

        if (normalizedName.length > 100) {
            res.status(400).json({
                message: "name must be at most 100 characters"
            });
            return;
        }

        const emailError = getEmailValidationError(normalizedEmail);
        if (emailError) {
            res.status(400).json({ message: emailError });
            return;
        }

        const passwordError = getPasswordValidationError(password);
        if (passwordError) {
            res.status(400).json({ message: passwordError });
            return;
        }

        const user = await registerUser({
            name: normalizedName,
            email: normalizedEmail,
            password
        });

        res.status(201).json({
            message: "User registered successfully",
            user
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const body = getRequestBody(req, res);
        if (!body) {
            return;
        }

        const { email, password } = body;
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            email.length === 0 ||
            password.length === 0
        ) {
            res.status(400).json({
                message: "email and password are required"
            });
            return;
        }

        const normalizedEmail = normalizeEmail(email);
        if (normalizedEmail.length === 0) {
            res.status(400).json({
                message: "email and password are required"
            });
            return;
        }

        const emailError = getEmailValidationError(normalizedEmail);
        if (emailError) {
            res.status(400).json({ message: emailError });
            return;
        }

        const passwordError = getPasswordValidationError(password);
        if (passwordError) {
            res.status(400).json({ message: passwordError });
            return;
        }

        const result = await loginUser({ email: normalizedEmail, password });
        setAuthCookie(res, result.token);

        res.status(200).json({
            message: "Login successful",
            token: result.token,
            user: result.user
        });
    } catch (error) {
        next(error);
    }
};

export function getCurrentUser(req: Request, res: Response): void {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });
        return;
    }

    res.status(200).json({
        success: true,
        user: req.user
    });
}

export function logout(_req: Request, res: Response): void {
    clearAuthCookie(res);

    res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
}
