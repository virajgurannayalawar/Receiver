import { Router } from "express";
import { fetchPickupRequests, pickup, assignReceiver, fetchActiveTask, fetchActiveReq, receivePayment, handlePaymentWebhook, confirmPicked, confirmArrival, confirmDelivery, checkPickupConfirmation } from "../controllers/pickupController.js";

import { jwtAuth } from "../middleware/jwtAuth.js";

const router = Router();

router.get("/fetchRequests", jwtAuth, fetchPickupRequests);
router.get("/activeTask", jwtAuth, fetchActiveTask);
router.get("/activeReq", jwtAuth, fetchActiveReq);
router.get("/checkPickupConfirmation", jwtAuth, checkPickupConfirmation);
router.post("/newRequest", jwtAuth, pickup);
router.post("/accepted", jwtAuth, assignReceiver);
router.post("/picked", jwtAuth, confirmPicked);
router.post("/arrived", jwtAuth, confirmArrival);
router.post("/confirmDelivery", jwtAuth, confirmDelivery);
router.post("/receivePayment", jwtAuth, receivePayment);
router.post("/payment-webhook", handlePaymentWebhook);

export default router;
