import type { Request, Response } from "express";

import { clearAuthCookie, getSafeNextPath } from "../middlewares/auth.middleware";

function getEmailQuery(value: unknown): string {
    return typeof value === "string" && value.length <= 255 ? value : "";
}

export function getLoginPage(req: Request, res: Response): void {
    res.setHeader("Cache-Control", "no-store");

    const nextPath = getSafeNextPath(req.query.next);
    if (req.user) {
        res.redirect(302, nextPath ?? "/tasks");
        return;
    }

    res.render("auth/login", {
        title: "Sign In",
        next: nextPath ?? "",
        nextQuery: nextPath ? encodeURIComponent(nextPath) : "",
        registered: req.query.registered === "1",
        email: getEmailQuery(req.query.email)
    });
}

export function getRegisterPage(req: Request, res: Response): void {
    res.setHeader("Cache-Control", "no-store");

    const nextPath = getSafeNextPath(req.query.next);
    if (req.user) {
        res.redirect(302, nextPath ?? "/tasks");
        return;
    }

    res.render("auth/register", {
        title: "Create Account",
        next: nextPath ?? "",
        nextQuery: nextPath ? encodeURIComponent(nextPath) : ""
    });
}

export function logout(_req: Request, res: Response): void {
    clearAuthCookie(res);
    res.setHeader("Cache-Control", "no-store");
    res.redirect(303, "/login");
}
