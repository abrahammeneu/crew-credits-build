import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, portfolioItemsTable, workCollaboratorsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { z } from "zod";

const router: IRouter = Router();

const AddCollaboratorBody = z.object({
  collaboratorName: z.string().min(1).max(120),
  collaboratorRole: z.string().min(1).max(120),
  collaboratorUserId: z.number().int().optional(),
});

router.get(
  "/portfolio/:id/collaborators",
  async (req, res): Promise<void> => {
    const itemId = parseInt(req.params.id as string);
    if (isNaN(itemId)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const collabs = await db.query.workCollaboratorsTable.findMany({
      where: eq(workCollaboratorsTable.portfolioItemId, itemId),
      with: {
        user: { columns: { id: true, name: true, specialty: true } },
      },
      orderBy: (t, { asc }) => [asc(t.createdAt)],
    });

    res.json(
      collabs.map((c) => ({
        id: c.id,
        collaboratorName: c.collaboratorName,
        collaboratorRole: c.collaboratorRole,
        collaboratorUserId: c.collaboratorUserId ?? null,
        user: c.user
          ? {
              id: c.user.id,
              name: c.user.name,
              specialty: (c.user as any).specialty ?? null,
            }
          : null,
      })),
    );
  },
);

router.post(
  "/portfolio/:id/collaborators",
  requireAuth,
  async (req, res): Promise<void> => {
    const itemId = parseInt(req.params.id as string);
    if (isNaN(itemId)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [item] = await db
      .select()
      .from(portfolioItemsTable)
      .where(eq(portfolioItemsTable.id, itemId));

    if (!item || item.userId !== req.userId) {
      res.status(403).json({ error: "Not authorized" });
      return;
    }

    const parsed = AddCollaboratorBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const [collab] = await db
      .insert(workCollaboratorsTable)
      .values({
        portfolioItemId: itemId,
        collaboratorName: parsed.data.collaboratorName,
        collaboratorRole: parsed.data.collaboratorRole,
        collaboratorUserId: parsed.data.collaboratorUserId ?? null,
      })
      .returning();

    res.status(201).json({
      id: collab.id,
      collaboratorName: collab.collaboratorName,
      collaboratorRole: collab.collaboratorRole,
      collaboratorUserId: collab.collaboratorUserId ?? null,
      user: null,
    });
  },
);

router.delete(
  "/portfolio/:id/collaborators/:collabId",
  requireAuth,
  async (req, res): Promise<void> => {
    const itemId = parseInt(req.params.id as string);
    const collabId = parseInt(req.params.collabId as string);
    if (isNaN(itemId) || isNaN(collabId)) {
      res.status(400).json({ error: "Invalid ID" });
      return;
    }

    const [item] = await db
      .select()
      .from(portfolioItemsTable)
      .where(eq(portfolioItemsTable.id, itemId));

    if (!item || item.userId !== req.userId) {
      res.status(403).json({ error: "Not authorized" });
      return;
    }

    await db
      .delete(workCollaboratorsTable)
      .where(
        and(
          eq(workCollaboratorsTable.id, collabId),
          eq(workCollaboratorsTable.portfolioItemId, itemId),
        ),
      );

    res.json({ success: true });
  },
);

export default router;
