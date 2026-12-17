import { Router } from "express";

import * as taskWebController from "../controllers/task.web.controller";
import { getLoginPage, getRegisterPage, logout } from "../controllers/auth.web.controller";
import { requireWebAuth } from "../middlewares/auth.middleware";

const router = Router();
const tasksRouter = Router();

router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

router.get("/login", getLoginPage);
router.get("/register", getRegisterPage);
router.post("/logout", logout);

tasksRouter.use(requireWebAuth);

tasksRouter.get("/", taskWebController.getTasksPage);
tasksRouter.get("/new", taskWebController.getNewTaskForm);
tasksRouter.post("/", taskWebController.createTaskFromForm);

tasksRouter.get("/:id", taskWebController.getTaskPage);
tasksRouter.get("/:id/edit", taskWebController.getEditTaskForm);
tasksRouter.post("/:id/edit", taskWebController.updateTaskFromForm);
tasksRouter.post("/:id/delete", taskWebController.deleteTaskFromForm);

router.use("/tasks", tasksRouter);

export default router;
