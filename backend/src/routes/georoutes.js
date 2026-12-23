import {Router} from "express";
import { returnGPSimulationStatus } from "../controllers/geoController";
import { jwtAuth } from "../middleware/jwtAuth";

const router=Router();

router.get("/getGPSimulationStatus",jwtAuth,returnGPSimulationStatus);

export default router;