import { Router } from "express";
import { fetchPickupRequests, pickup, assignReceiver, fetchActiveTask, fetchActiveReq, createQr, confirmPicked, confirmArrival, confirmDelivery } from "../controllers/pickupController.js";
import { verifyPickupId } from "../middleware/verifyPickupId.js";

import { jwtAuth } from "../middleware/jwtAuth.js";

const router = Router();

router.get("/fetchRequests", jwtAuth, fetchPickupRequests);
router.get("/activeTask", jwtAuth, fetchActiveTask);
router.get("/activeReq", jwtAuth, fetchActiveReq);
router.post("/newRequest", jwtAuth, pickup);
router.post("/accepted", jwtAuth, assignReceiver);
router.post("/picked",jwtAuth,verifyPickupId("receiver"),confirmPicked);
router.post("/arrived", jwtAuth, verifyPickupId("receiver"),confirmArrival);
router.post("/confirmDelivery", jwtAuth, verifyPickupId("receiver"),confirmDelivery);
router.post("/receivePayment", jwtAuth,verifyPickupId("receiver"), createQr);

export default router;
