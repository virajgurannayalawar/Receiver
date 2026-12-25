import { Router } from "express";
import { jwtAuth } from "../middleware/jwtAuth.js";
import { getProfile } from "../controllers/profileController.js";

const router = Router();

router.get("/me", jwtAuth, getProfile);

export default router;
