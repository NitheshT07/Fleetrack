// // backend/routes/dashboardRoutes.js
// import express from "express";
// import { getDashboardStats } from "../controllers/dashboardController.js";

// const router = express.Router();
// router.get("/", getDashboardStats);
// export default router;



import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { answerFleetQuestion } from "../controllers/aiController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
const router = express.Router();

router.get("/", authMiddleware, getDashboardStats);
router.post("/ask", authMiddleware, answerFleetQuestion);

export default router;
