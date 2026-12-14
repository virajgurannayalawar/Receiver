import { handleTransactionUpdate } from "../controllers/pickupController";
import { verifySignature } from "../middleware/hmacAuth";
import { Router } from "express";

const router=Router();

router.use("/transactionUpdate",verifySignature,handleTransactionUpdate);

export default router;