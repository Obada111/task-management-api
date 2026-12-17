import type { Request, Response, NextFunction } from "express";

function isWebRequest(req: Request): boolean {
    return req.path === "/tasks" || req.path.startsWith("/tasks/") ||
        req.path === "/login" || req.path === "/register" || req.path === "/logout";
}

export function notFoundHandler(req: Request, res: Response) {
    if (isWebRequest(req)) {
        res.status(404).render("error", {
            title: "Page Not Found",
            message: "The page you are looking for does not exist."
        });
        return;
    }

    res.status(404).json({
        success: false,
        message: "Route not found"
    });
}

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
    console.error(err);

    if (res.headersSent) {
        next(err);
        return;
    }

    const status = "status" in err && typeof err.status === "number"
        ? err.status
        : "statusCode" in err && typeof err.statusCode === "number"
            ? err.statusCode
            : undefined;

    if (err instanceof SyntaxError && status === 400) {
        res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
        return;
    }

    if (status === 413) {
        if (isWebRequest(req)) {
            res.status(413).render("error", {
                title: "Request Too Large",
                message: "The submitted data is too large. Please shorten your input and try again."
            });
            return;
        }

        res.status(413).json({
            success: false,
            message: "Payload too large"
        });
        return;
    }

    if (status !== undefined && status >= 400 && status < 500) {
        res.status(status).json({
            success: false,
            message: err.message
        });
        return;
    }

    if (isWebRequest(req)) {
        res.status(500).render("error", {
            title: "Server Error",
            message: "Something went wrong. Please try again."
        });
        return;
    }

    res.status(500).json({
        success: false,
        message: "Server error"
    });
}
