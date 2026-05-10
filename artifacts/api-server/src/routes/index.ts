import { Router, type IRouter } from "express";
import healthRouter from "./health";
import textbooksRouter from "./textbooks";
import lessonsRouter from "./lessons";
import questionsRouter from "./questions";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(textbooksRouter);
router.use(lessonsRouter);
router.use(questionsRouter);
router.use(dashboardRouter);

export default router;
