import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, creditsTable, usersTable, projectsTable } from "@workspace/db";
import { toUserDto } from "./auth";
import { toProjectDto } from "./projects";

const router: IRouter = Router();

router.get("/feed", async (_req, res): Promise<void> => {
  const credits = await db.query.creditsTable.findMany({
    where: eq(creditsTable.verificationStatus, "verified"),
    with: { user: true, project: true },
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    limit: 30,
  });

  const feed = credits.map((c) => ({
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

  res.json(feed);
});

router.get("/stats", async (_req, res): Promise<void> => {
  const [usersCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable);
  const [projectsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(projectsTable);
  const [creditsCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(creditsTable);
  const [verifiedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(creditsTable)
    .where(eq(creditsTable.verificationStatus, "verified"));

  res.json({
    totalArtists: usersCount?.count ?? 0,
    totalProjects: projectsCount?.count ?? 0,
    totalCredits: creditsCount?.count ?? 0,
    verifiedCredits: verifiedCount?.count ?? 0,
  });
});

router.get("/connections/recommended", async (_req, res): Promise<void> => {
  const users = await db.select().from(usersTable).limit(5);
  res.json(users.map((u) => toUserDto(u)));
});

export default router;
