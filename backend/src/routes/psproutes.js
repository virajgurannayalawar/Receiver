import { transactionSucced } from "../controllers/pickupController.js";
import { verifySignature } from "../middleware/hmacAuth.js";
import { Router } from "express";

const router=Router();

router.post("/transactionSucced",verifySignature,transactionSucced);

export default router;