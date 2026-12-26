import type { Request, Response, NextFunction } from "express";

export function notFoundHandler(req: Request, res: Response) {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
}

export function errorHandler(err: Error & { type?: string }, req: Request, res: Response, next: NextFunction) {
    // express.json() throws this error when the request body is not valid JSON
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON body"
        });
    }

    console.log(err);
    res.status(500).json({
        success: false,
        message: "Server error"
    });
}
