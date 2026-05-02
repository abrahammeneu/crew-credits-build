import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, creditsTable, projectsTable, usersTable } from "@workspace/db";
import {
  CreateCreditBody,
  GetCreditParams,
  ApproveCreditParams,
  RejectCreditParams,
  ListCreditsQueryParams,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { toUserDto } from "./auth";
import { toProjectDto } from "./projects";

const router: IRouter = Router();

router.get("/credits", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListCreditsQueryParams.safeParse(req.query);
  const status = parsed.success ? parsed.data.status : undefined;

  const credits = await db.query.creditsTable.findMany({
    where: status ? eq(creditsTable.verificationStatus, status) : undefined,
    with: { user: true, project: true },
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    limit: 100,
  });

  const result = credits.map((c) => ({
    id: c.id,
    userId: c.userId,
    projectId: c.projectId,
    department: c.department,
    role: c.role,
    specificContribution: c.specificContribution ?? null,
    verificationStatus: c.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: c.createdAt.toISOString(),
    user: toUserDto(c.user),
    project: toProjectDto(c.project),
  }));

  res.json(result);
});

router.post("/credits", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateCreditBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [credit] = await db
    .insert(creditsTable)
    .values({
      userId: req.userId!,
      projectId: parsed.data.projectId,
      department: parsed.data.department,
      role: parsed.data.role,
      specificContribution: parsed.data.specificContribution ?? null,
      verificationStatus: "pending",
    })
    .returning();

  res.status(201).json({
    id: credit.id,
    userId: credit.userId,
    projectId: credit.projectId,
    department: credit.department,
    role: credit.role,
    specificContribution: credit.specificContribution ?? null,
    verificationStatus: credit.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: credit.createdAt.toISOString(),
  });
});

router.get("/credits/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetCreditParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const credit = await db.query.creditsTable.findFirst({
    where: eq(creditsTable.id, params.data.id),
    with: { user: true, project: true },
  });

  if (!credit) {
    res.status(404).json({ error: "Credit not found" });
    return;
  }

  res.json({
    id: credit.id,
    userId: credit.userId,
    projectId: credit.projectId,
    department: credit.department,
    role: credit.role,
    specificContribution: credit.specificContribution ?? null,
    verificationStatus: credit.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: credit.createdAt.toISOString(),
    user: toUserDto(credit.user),
    project: toProjectDto(credit.project),
  });
});

router.post("/credits/:id/approve", requireAdmin, async (req, res): Promise<void> => {
  const params = ApproveCreditParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [credit] = await db
    .update(creditsTable)
    .set({ verificationStatus: "verified" })
    .where(eq(creditsTable.id, params.data.id))
    .returning();

  if (!credit) {
    res.status(404).json({ error: "Credit not found" });
    return;
  }

  res.json({
    id: credit.id,
    userId: credit.userId,
    projectId: credit.projectId,
    department: credit.department,
    role: credit.role,
    specificContribution: credit.specificContribution ?? null,
    verificationStatus: credit.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: credit.createdAt.toISOString(),
  });
});

router.post("/credits/:id/reject", requireAdmin, async (req, res): Promise<void> => {
  const params = RejectCreditParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [credit] = await db
    .update(creditsTable)
    .set({ verificationStatus: "rejected" })
    .where(eq(creditsTable.id, params.data.id))
    .returning();

  if (!credit) {
    res.status(404).json({ error: "Credit not found" });
    return;
  }

  res.json({
    id: credit.id,
    userId: credit.userId,
    projectId: credit.projectId,
    department: credit.department,
    role: credit.role,
    specificContribution: credit.specificContribution ?? null,
    verificationStatus: credit.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: credit.createdAt.toISOString(),
  });
});

export default router;
