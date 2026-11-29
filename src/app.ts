import path from "node:path";
import { engine } from "express-handlebars";
import express from "express";

import taskRoutes from "./routes/task.routes";
import webRoutes from "./routes/web.routes";

import {
    notFoundHandler,
    errorHandler
} from "./middlewares/error.middleware";

const app = express();

app.engine("hbs", engine({
    extname: ".hbs",
    defaultLayout: "main",
    layoutsDir: path.join(__dirname, "views/layouts"),
    partialsDir: path.join(__dirname, "views/partials"),
    helpers: {
        eq: (a?: unknown, b?: unknown): boolean => a === b
    }
}));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "..", "public")));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Server is running"
    });
});

app.use("/api/tasks", taskRoutes);
app.use("/tasks", webRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
