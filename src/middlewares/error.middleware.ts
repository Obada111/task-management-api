import type { Request, Response, NextFunction } from "express";

function isWebRequest(req: Request): boolean {
    return req.path === "/tasks" || req.path.startsWith("/tasks/");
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
    console.log(err);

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
