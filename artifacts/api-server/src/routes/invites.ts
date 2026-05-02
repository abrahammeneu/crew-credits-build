import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, invitesTable } from "@workspace/db";
import { ValidateInviteBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { randomBytes } from "crypto";

const router: IRouter = Router();

function generateCode(): string {
  return randomBytes(6).toString("hex").toUpperCase();
}

function toInviteDto(invite: typeof invitesTable.$inferSelect) {
  return {
    id: invite.id,
    inviteCode: invite.inviteCode,
    senderId: invite.senderId,
    status: invite.status as "pending" | "used",
    createdAt: invite.createdAt.toISOString(),
    usedAt: invite.usedAt?.toISOString() ?? null,
  };
}

router.get("/invites", requireAuth, async (req, res): Promise<void> => {
  const invites = await db
    .select()
    .from(invitesTable)
    .where(eq(invitesTable.senderId, req.userId!))
    .orderBy(invitesTable.createdAt);

  res.json(invites.map(toInviteDto));
});

router.post("/invites", requireAuth, async (req, res): Promise<void> => {
  const code = generateCode();

  const [invite] = await db
    .insert(invitesTable)
    .values({ inviteCode: code, senderId: req.userId! })
    .returning();

  res.status(201).json(toInviteDto(invite));
});

router.post("/invites/validate", async (req, res): Promise<void> => {
  const parsed = ValidateInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const [invite] = await db
    .select()
    .from(invitesTable)
    .where(eq(invitesTable.inviteCode, parsed.data.code));

  if (!invite || invite.status !== "pending") {
    res.status(400).json({ error: "Invalid or already used invite code" });
    return;
  }

  res.json({ success: true });
});

export default router;
