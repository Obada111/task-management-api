import { Router } from "express";

import { getCurrentUser, login, logout, register } from "../controllers/auth.controller";
import { requireAuth } from "../middlewares/auth.middleware";
import { loginRateLimiter, registerRateLimiter } from "../middlewares/rate-limit.middleware";

const router = Router();

router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

router.post("/register", registerRateLimiter, register);
router.post("/login", loginRateLimiter, login);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;
