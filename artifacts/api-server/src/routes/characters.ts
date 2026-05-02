import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, charactersTable } from "@workspace/db";

const router: IRouter = Router();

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
