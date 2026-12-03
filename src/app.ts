import path from "node:path";
import { engine } from "express-handlebars";
import express from "express";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes";
import taskRoutes from "./routes/task.routes";
import webRoutes from "./routes/web.routes";

import { attachAuthUser } from "./middlewares/auth.middleware";

import {
    notFoundHandler,
    errorHandler
} from "./middlewares/error.middleware";

const app = express();

app.disable("x-powered-by");

app.use(helmet({
    contentSecurityPolicy: {
        useDefaults: true,
        directives: {
            "default-src": ["'self'"],
            "script-src": ["'self'"],
            "style-src": ["'self'"],
            "img-src": ["'self'", "data:"],
            "font-src": ["'self'"],
            "connect-src": ["'self'"],
            "object-src": ["'none'"],
            "base-uri": ["'self'"],
            "form-action": ["'self'"],
            "frame-ancestors": ["'none'"],
            "upgrade-insecure-requests": null
        }
    },
    xFrameOptions: { action: "deny" },
    referrerPolicy: { policy: "no-referrer" },
    strictTransportSecurity: process.env.NODE_ENV === "production"
        ? { maxAge: 15552000, includeSubDomains: true }
        : false
}));

app.use((_req, res, next) => {
    res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
    );
    next();
});

app.engine("hbs", engine({
    extname: ".hbs",
    defaultLayout: "main",
    layoutsDir: path.join(__dirname, "views/layouts"),
    partialsDir: path.join(__dirname, "views/partials"),
    helpers: {
        eq: (a?: unknown, b?: unknown): boolean => a === b,
        formatDate: (value?: unknown): string => {
            if (value === null || value === undefined || value === "") {
                return "";
            }

            if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
                const [year, month, day] = value.split("-").map(Number);
                const dateOnly = new Date(Date.UTC(year, month - 1, day));

                if (Number.isNaN(dateOnly.getTime())) {
                    return value;
                }

                return new Intl.DateTimeFormat("en", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC"
                }).format(dateOnly);
            }

            const date = value instanceof Date
                ? value
                : new Date(value as string | number);

            if (Number.isNaN(date.getTime())) {
                return String(value);
            }

            return new Intl.DateTimeFormat("en", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            }).format(date);
        }
    }
}));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "..", "public")));

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));

app.use((req, res, next) => {
    if (req.body !== undefined) {
        next();
        return;
    }

    if (req.method !== "POST" && req.method !== "PUT" && req.method !== "PATCH") {
        next();
        return;
    }

    const contentLength = Number(req.headers["content-length"] ?? "0");
    const hasBody = (Number.isFinite(contentLength) && contentLength > 0) ||
        Boolean(req.headers["transfer-encoding"]);

    if (!hasBody) {
        req.body = {};
        next();
        return;
    }

    const isWebRoute = req.path === "/tasks" ||
        req.path.startsWith("/tasks/") ||
        req.path === "/login" ||
        req.path === "/register" ||
        req.path === "/logout";

    if (isWebRoute) {
        res.status(400).render("error", {
            title: "Bad Request",
            message: "Unsupported or missing Content-Type. Please submit the form again."
        });
        return;
    }

    res.status(400).json({
        success: false,
        message: "Unsupported Content-Type. Send application/json or application/x-www-form-urlencoded."
    });
});

app.use(attachAuthUser);

app.get("/", (req, res) => {
    res.redirect(302, req.user ? "/tasks" : "/login");
});

app.get("/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is running"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use(webRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
