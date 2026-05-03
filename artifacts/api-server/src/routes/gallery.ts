import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, portfolioItemsTable } from "@workspace/db";

const router: IRouter = Router();

function toGalleryDto(item: any) {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? null,
    type: item.type,
    category: item.category ?? null,
    mediaUrl: item.mediaUrl ?? null,
    thumbnailUrl: item.thumbnailUrl ?? null,
    beforeUrl: item.beforeUrl ?? null,
    afterUrl: item.afterUrl ?? null,
    tags: item.tags ?? [],
    sceneName: item.sceneName ?? null,
    shotCode: item.shotCode ?? null,
    filmMinute: item.filmMinute ?? null,
    sequenceName: item.sequenceName ?? null,
    isFeatured: item.isFeatured,
    viewCount: item.viewCount,
    likeCount: item.likeCount,
    createdAt: item.createdAt.toISOString(),
    user: item.user
      ? {
          id: item.user.id,
          name: item.user.name,
          specialty: item.user.specialty ?? null,
          isVerified: item.user.isVerified,
        }
      : null,
    character: item.character
      ? {
          id: item.character.id,
          name: item.character.name,
          species: item.character.species ?? null,
          role: item.character.role ?? null,
        }
      : null,
    collaborators: (item.collaborators ?? []).map((c: any) => ({
      id: c.id,
      collaboratorName: c.collaboratorName,
      collaboratorRole: c.collaboratorRole,
      collaboratorUserId: c.collaboratorUserId ?? null,
      user: c.user ? { id: c.user.id, name: c.user.name } : null,
    })),
  };
}

router.get("/projects/:id/gallery", async (req, res): Promise<void> => {
  const projectId = parseInt(req.params.id as string);
  if (isNaN(projectId)) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const { category, characterId, type } = req.query;

  const items = await db.query.portfolioItemsTable.findMany({
    where: eq(portfolioItemsTable.projectId, projectId),
    with: {
      user: true,
      character: true,
      collaborators: {
        with: {
          user: { columns: { id: true, name: true, specialty: true } },
        },
      },
    },
    orderBy: (t, { desc }) => [desc(t.isFeatured), desc(t.createdAt)],
  });

  let filtered = items;

  if (category && typeof category === "string") {
    filtered = filtered.filter((i) => i.category === category);
  }
  if (characterId) {
    const cid = parseInt(characterId as string);
    if (!isNaN(cid)) filtered = filtered.filter((i) => i.characterId === cid);
  }
  if (type && typeof type === "string") {
    filtered = filtered.filter((i) => i.type === type);
  }

  res.json(filtered.map(toGalleryDto));
});

export default router;
