import { Router, type IRouter } from "express";
import { eq, ilike, sql } from "drizzle-orm";
import { db, projectsTable, creditsTable, usersTable } from "@workspace/db";
import {
  GetProjectParams,
  CreateProjectBody,
  ListProjectsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { toUserDto } from "./auth";

const router: IRouter = Router();

function toProjectDto(
  project: typeof projectsTable.$inferSelect,
  creditCount = 0,
) {
  return {
    id: project.id,
    title: project.title,
    releaseYear: project.releaseYear ?? null,
    studio: project.studio ?? null,
    posterImage: project.posterImage ?? null,
    genre: project.genre ?? null,
    description: project.description ?? null,
    creditCount,
    createdAt: project.createdAt.toISOString(),
  };
}

router.get("/projects/featured", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable).limit(6);

  const featuredWithCounts = await Promise.all(
    projects.map(async (p) => {
      const [countResult] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(creditsTable)
        .where(eq(creditsTable.projectId, p.id));

      const rating = 4.0 + Math.random() * 0.9;
      return {
        ...toProjectDto(p, countResult?.count ?? 0),
        rating: Math.round(rating * 10) / 10,
      };
    }),
  );

  res.json(featuredWithCounts);
});

router.get("/projects", async (req, res): Promise<void> => {
  const parsed = ListProjectsQueryParams.safeParse(req.query);
  const q = parsed.success ? parsed.data.q : undefined;

  let projects;
  if (q) {
    projects = await db
      .select()
      .from(projectsTable)
      .where(ilike(projectsTable.title, `%${q}%`))
      .limit(50);
  } else {
    projects = await db.select().from(projectsTable).limit(50);
  }

  const projectsWithCounts = await Promise.all(
    projects.map(async (p) => {
      const [countResult] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(creditsTable)
        .where(eq(creditsTable.projectId, p.id));
      return toProjectDto(p, countResult?.count ?? 0);
    }),
  );

  res.json(projectsWithCounts);
});

router.post("/projects", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [project] = await db
    .insert(projectsTable)
    .values(parsed.data)
    .returning();

  res.status(201).json(toProjectDto(project));
});

router.get("/projects/:id", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, params.data.id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const credits = await db.query.creditsTable.findMany({
    where: eq(creditsTable.projectId, params.data.id),
    with: { user: true },
    orderBy: (c, { asc }) => [asc(c.department), asc(c.role)],
  });

  const creditsWithUser = credits.map((c) => ({
    id: c.id,
    userId: c.userId,
    projectId: c.projectId,
    department: c.department,
    role: c.role,
    specificContribution: c.specificContribution ?? null,
    verificationStatus: c.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: c.createdAt.toISOString(),
    user: toUserDto(c.user),
  }));

  res.json({
    ...toProjectDto(project, credits.length),
    credits: creditsWithUser,
  });
});

export { toProjectDto };
export default router;
