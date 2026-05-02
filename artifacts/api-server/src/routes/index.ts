import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import projectsRouter from "./projects";
import creditsRouter from "./credits";
import invitesRouter from "./invites";
import feedRouter from "./feed";
import portfolioRouter from "./portfolio";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(projectsRouter);
router.use(creditsRouter);
router.use(invitesRouter);
router.use(feedRouter);
router.use(portfolioRouter);

export default router;
