import { Router } from "express";
import { jwtAuth } from "../middleware/jwtAuth.js";
import {
  getReceiverHistory,
  getRequesterHistory,
} from "../controllers/historyController.js";

const router = Router();

router.get("/receiver", jwtAuth, getReceiverHistory);
router.get("/requester", jwtAuth, getRequesterHistory);

export default router;
