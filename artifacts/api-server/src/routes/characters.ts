import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, charactersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { z } from "zod";

const router: IRouter = Router();

const CreateCharacterBody = z.object({
  name: z.string().min(1),
  role: z.string().optional(),
  species: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
});

router.post("/projects/:id/characters", requireAuth, async (req, res): Promise<void> => {
  const projectId = parseInt(req.params.id as string);
  if (isNaN(projectId)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }
  const parsed = CreateCharacterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [char] = await db
    .insert(charactersTable)
    .values({
      projectId,
      name: parsed.data.name,
      role: parsed.data.role ?? null,
      species: parsed.data.species ?? null,
      description: parsed.data.description ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
    })
    .returning();
  res.status(201).json({
    id: char.id,
    projectId: char.projectId,
    name: char.name,
    role: char.role ?? null,
    species: char.species ?? null,
    description: char.description ?? null,
    imageUrl: char.imageUrl ?? null,
  });
});

router.get("/projects/:id/characters", async (req, res): Promise<void> => {
  const projectId = parseInt(req.params.id);
  if (isNaN(projectId)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const chars = await db
    .select()
    .from(charactersTable)
    .where(eq(charactersTable.projectId, projectId))
    .orderBy(charactersTable.name);

  res.json(
    chars.map((c) => ({
      id: c.id,
      projectId: c.projectId,
      name: c.name,
      role: c.role ?? null,
      species: c.species ?? null,
      description: c.description ?? null,
      imageUrl: c.imageUrl ?? null,
    })),
  );
});

export default router;
