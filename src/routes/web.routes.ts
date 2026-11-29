import { Router } from "express";

import * as taskWebController from "../controllers/task.web.controller";

const router = Router();

router.get("/", taskWebController.getTasksPage);
router.get("/new", taskWebController.getNewTaskForm);
router.post("/", taskWebController.createTaskFromForm);

router.get("/:id", taskWebController.getTaskPage);
router.get("/:id/edit", taskWebController.getEditTaskForm);
router.post("/:id/edit", taskWebController.updateTaskFromForm);
router.post("/:id/delete", taskWebController.deleteTaskFromForm);

export default router;
