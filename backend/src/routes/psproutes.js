import { handleTransactionUpdate } from "../controllers/pickupController";
import { verifySignature } from "../middleware/hmacAuth";
import { Router } from "express";

const router=Router();

router.post("/transactionUpdate",verifySignature,handleTransactionUpdate);

export default router;