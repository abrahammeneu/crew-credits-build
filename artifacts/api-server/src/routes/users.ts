import { Router, type IRouter } from "express";
import { eq, ilike, or, sql } from "drizzle-orm";
import { db, usersTable, creditsTable } from "@workspace/db";
import {
  GetUserParams,
  GetUserCreditsParams,
  UpdateMyProfileBody,
  ListUsersQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { toUserDto } from "./auth";

const router: IRouter = Router();

function toCreditWithProject(credit: {
  id: number;
  userId: number;
  projectId: number;
  department: string;
  role: string;
  specificContribution: string | null;
  verificationStatus: string;
  createdAt: Date;
  project: {
    id: number;
    title: string;
    releaseYear: number | null;
    studio: string | null;
    posterImage: string | null;
    genre: string | null;
    description: string | null;
    createdAt: Date;
  };
}) {
  return {
    id: credit.id,
    userId: credit.userId,
    projectId: credit.projectId,
    department: credit.department,
    role: credit.role,
    specificContribution: credit.specificContribution ?? null,
    verificationStatus: credit.verificationStatus as "pending" | "verified" | "rejected",
    createdAt: credit.createdAt.toISOString(),
    project: {
      id: credit.project.id,
      title: credit.project.title,
      releaseYear: credit.project.releaseYear ?? null,
      studio: credit.project.studio ?? null,
      posterImage: credit.project.posterImage ?? null,
      genre: credit.project.genre ?? null,
      description: credit.project.description ?? null,
      creditCount: 0,
      createdAt: credit.project.createdAt.toISOString(),
    },
  };
}

router.get("/users", async (req, res): Promise<void> => {
  const parsed = ListUsersQueryParams.safeParse(req.query);
  const q = parsed.success ? parsed.data.q : undefined;
  const specialty = parsed.success ? parsed.data.specialty : undefined;

  let users = await db.select().from(usersTable).limit(50);

  if (q) {
    users = await db
      .select()
      .from(usersTable)
      .where(
        or(
          ilike(usersTable.name, `%${q}%`),
          ilike(usersTable.specialty, `%${q}%`),
        ),
      )
      .limit(50);
  } else if (specialty) {
    users = await db
      .select()
      .from(usersTable)
      .where(ilike(usersTable.specialty, `%${specialty}%`))
      .limit(50);
  }

  res.json(users.map((u) => toUserDto(u)));
});

router.patch("/users/me/profile", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, req.userId!))
    .returning();

  res.json(toUserDto(user));
});

router.get("/users/:id/credits", async (req, res): Promise<void> => {
  const params = GetUserCreditsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const credits = await db.query.creditsTable.findMany({
    where: eq(creditsTable.userId, params.data.id),
    with: { project: true },
    orderBy: (c, { desc }) => [desc(c.createdAt)],
  });

  res.json(credits.map(toCreditWithProject));
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const params = GetUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, params.data.id));

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const userCredits = await db.query.creditsTable.findMany({
    where: eq(creditsTable.userId, params.data.id),
    with: { project: true },
    orderBy: (c, { desc }) => [desc(c.createdAt)],
  });

  const creditCount = userCredits.filter(
    (c) => c.verificationStatus === "verified",
  ).length;

  res.json({
    ...toUserDto(user, creditCount),
    credits: userCredits.map(toCreditWithProject),
  });
});

export { toCreditWithProject };
export default router;
