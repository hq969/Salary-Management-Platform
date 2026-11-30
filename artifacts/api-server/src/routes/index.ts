import { Router, type IRouter } from "express";
import healthRouter from "./health";
import employeesRouter from "./employees";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(employeesRouter);
router.use(insightsRouter);

export default router;
