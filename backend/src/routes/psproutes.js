import { handleTransactionUpdate } from "../controllers/pickupController.js";
import { verifySignature } from "../middleware/hmacAuth.js";
import { Router } from "express";
import { verifyPickupId } from "../middleware/verifyPickupId.js";

const router=Router();

router.post("/transactionUpdate",verifySignature,verifyPickupId("payment-gateway"),handleTransactionUpdate);

export default router;