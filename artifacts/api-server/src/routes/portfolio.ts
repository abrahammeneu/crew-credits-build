import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, portfolioItemsTable, projectsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { z } from "zod";

const router: IRouter = Router();

const CreatePortfolioItemBody = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(["image", "video", "breakdown", "personal"]).default("image"),
  mediaUrl: z.string().optional(),
  beforeUrl: z.string().optional(),
  afterUrl: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  projectId: z.number().int().optional(),
  tags: z.array(z.string()).optional(),
  isFeatured: z.boolean().optional().default(false),
});

const UpdatePortfolioItemBody = CreatePortfolioItemBody.partial();

function toPortfolioDto(
  item: typeof portfolioItemsTable.$inferSelect & {
    project?: { id: number; title: string; releaseYear: number | null; studio: string | null } | null;
  },
) {
  return {
    id: item.id,
    userId: item.userId,
    projectId: item.projectId ?? null,
    title: item.title,
    description: item.description ?? null,
    type: item.type,
    mediaUrl: item.mediaUrl ?? null,
    beforeUrl: item.beforeUrl ?? null,
    afterUrl: item.afterUrl ?? null,
    thumbnailUrl: item.thumbnailUrl ?? null,
    tags: item.tags ?? [],
    isFeatured: item.isFeatured,
    viewCount: item.viewCount,
    likeCount: item.likeCount,
    createdAt: item.createdAt.toISOString(),
    project: item.project
      ? {
          id: item.project.id,
          title: item.project.title,
          releaseYear: item.project.releaseYear ?? null,
          studio: item.project.studio ?? null,
        }
      : null,
  };
}

router.get("/users/:id/portfolio", async (req, res): Promise<void> => {
  const userId = parseInt(req.params.id);
  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  const items = await db.query.portfolioItemsTable.findMany({
    where: eq(portfolioItemsTable.userId, userId),
    with: { project: true },
    orderBy: (t, { desc }) => [desc(t.isFeatured), desc(t.createdAt)],
  });

  res.json(items.map(toPortfolioDto));
});

router.post("/portfolio", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePortfolioItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db
    .insert(portfolioItemsTable)
    .values({
      userId: req.userId!,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      type: parsed.data.type,
      mediaUrl: parsed.data.mediaUrl ?? null,
      beforeUrl: parsed.data.beforeUrl ?? null,
      afterUrl: parsed.data.afterUrl ?? null,
      thumbnailUrl: parsed.data.thumbnailUrl ?? null,
      projectId: parsed.data.projectId ?? null,
      tags: parsed.data.tags ?? [],
      isFeatured: parsed.data.isFeatured ?? false,
    })
    .returning();

  const withProject = await db.query.portfolioItemsTable.findFirst({
    where: eq(portfolioItemsTable.id, item.id),
    with: { project: true },
  });

  res.status(201).json(toPortfolioDto(withProject!));
});

router.patch("/portfolio/:id", requireAuth, async (req, res): Promise<void> => {
  const itemId = parseInt(req.params.id);
  if (isNaN(itemId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(portfolioItemsTable)
    .where(eq(portfolioItemsTable.id, itemId));

  if (!existing || existing.userId !== req.userId) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  const parsed = UpdatePortfolioItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(portfolioItemsTable)
    .set(parsed.data)
    .where(eq(portfolioItemsTable.id, itemId))
    .returning();

  const withProject = await db.query.portfolioItemsTable.findFirst({
    where: eq(portfolioItemsTable.id, updated.id),
    with: { project: true },
  });

  res.json(toPortfolioDto(withProject!));
});

router.delete("/portfolio/:id", requireAuth, async (req, res): Promise<void> => {
  const itemId = parseInt(req.params.id);
  if (isNaN(itemId)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(portfolioItemsTable)
    .where(eq(portfolioItemsTable.id, itemId));

  if (!existing || existing.userId !== req.userId) {
    res.status(403).json({ error: "Not authorized" });
    return;
  }

  await db
    .delete(portfolioItemsTable)
    .where(eq(portfolioItemsTable.id, itemId));

  res.json({ success: true });
});

export default router;
