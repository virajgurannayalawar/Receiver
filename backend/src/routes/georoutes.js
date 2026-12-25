import {Router} from "express";
import { returnGPSimulationStatus,configGPS,updateCurrentLocation } from "../controllers/geoController.js";
import { validateCurrentLocation } from "../middleware/geoMiddlewares.js";
import { jwtAuth } from "../middleware/jwtAuth.js";

const router=Router();

router.get("/getGPSimulationStatus",jwtAuth,returnGPSimulationStatus);
router.post("/gpsConfig",jwtAuth,configGPS);
  
export default router;