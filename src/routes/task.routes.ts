import { Router } from "express";

import * as taskController from "../controllers/task.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { taskRateLimiter } from "../middlewares/rate-limit.middleware";
import { validateTask } from "../middlewares/validate.middleware";

const router = Router();

router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.vary("Cookie");
    res.vary("Authorization");
    next();
});

router.use(taskRateLimiter);
router.use(requireAuth);

router.get("/stats", taskController.getTaskStats);
router.get("/", taskController.getTasks);
router.post("/", validateTask, taskController.createTask);
router.get("/:id", taskController.getTaskById);
router.put("/:id", validateTask, taskController.updateTask);
router.patch("/:id/status", validateTask, taskController.updateTaskStatus);
router.delete("/:id", taskController.deleteTask);

export default router;
