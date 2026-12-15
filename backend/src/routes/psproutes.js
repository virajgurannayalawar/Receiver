import { handleTransactionUpdate } from "../controllers/pickupController.js";
import { verifySignature } from "../middleware/hmacAuth.js";
import { Router } from "express";

const router=Router();

router.post("/transactionUpdate",verifySignature,handleTransactionUpdate);

export default router;