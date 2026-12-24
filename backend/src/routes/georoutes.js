import {Router} from "express";
import { returnGPSimulationStatus,configGPS } from "../controllers/geoController.js";
import { jwtAuth } from "../middleware/jwtAuth.js";

const router=Router();

router.get("/getGPSimulationStatus",jwtAuth,returnGPSimulationStatus);
router.post("/gpsConfig",jwtAuth,configGPS);

export default router;