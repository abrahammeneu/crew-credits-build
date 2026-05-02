import { Router, type IRouter } from "express";
import { ilike, desc, sql } from "drizzle-orm";
import { db, globalTagsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/tags/suggest", async (req, res): Promise<void> => {
  const q = (req.query.q as string) ?? "";

  const tags = await db
    .select()
    .from(globalTagsTable)
    .where(q.length > 0 ? ilike(globalTagsTable.name, `%${q}%`) : undefined)
    .orderBy(desc(globalTagsTable.usageCount), globalTagsTable.name)
    .limit(20);

  res.json(tags.map((t) => ({ id: t.id, name: t.name, category: t.category ?? null, usageCount: t.usageCount })));
});

router.post("/tags", requireAuth, async (req, res): Promise<void> => {
  const { name, category } = req.body as { name?: string; category?: string };
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "name required" });
    return;
  }

  const existing = await db
    .select()
    .from(globalTagsTable)
    .where(ilike(globalTagsTable.name, name.trim()))
    .limit(1);

  if (existing.length > 0) {
    res.json({ id: existing[0].id, name: existing[0].name, category: existing[0].category ?? null, usageCount: existing[0].usageCount });
    return;
  }

  const [tag] = await db
    .insert(globalTagsTable)
    .values({ name: name.trim(), category: category ?? null })
    .returning();

  res.status(201).json({ id: tag.id, name: tag.name, category: tag.category ?? null, usageCount: tag.usageCount });
});

export default router;
