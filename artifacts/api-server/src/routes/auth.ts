import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, invitesTable } from "@workspace/db";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { hashPassword, comparePassword, signToken } from "../lib/auth";
import { requireAuth } from "../middlewares/requireAuth";
import { randomBytes } from "crypto";

const router: IRouter = Router();

function toUserDto(user: typeof usersTable.$inferSelect, creditCount = 0) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    bio: user.bio ?? null,
    specialty: user.specialty ?? null,
    profileImage: user.profileImage ?? null,
    isVerified: user.isVerified,
    isAdmin: user.isAdmin,
    creditCount,
    followerCount: 0,
    followingCount: 0,
    location: user.location ?? null,
    websiteUrl: user.websiteUrl ?? null,
    linkedinUrl: user.linkedinUrl ?? null,
    availability: user.availability ?? null,
    skills: user.skills ?? [],
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password, name, specialty, inviteCode } = parsed.data;

  const [invite] = await db
    .select()
    .from(invitesTable)
    .where(eq(invitesTable.inviteCode, inviteCode));

  if (!invite || invite.status !== "pending") {
    res.status(400).json({ error: "Invalid or already used invite code" });
    return;
  }

  const [existingUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (existingUser) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await hashPassword(password);

  const [user] = await db
    .insert(usersTable)
    .values({
      email,
      passwordHash,
      name,
      specialty: specialty ?? null,
      invitedById: invite.senderId,
    })
    .returning();

  await db
    .update(invitesTable)
    .set({ status: "used", usedAt: new Date() })
    .where(eq(invitesTable.id, invite.id));

  const token = signToken({ userId: user.id, isAdmin: user.isAdmin });
  res.status(201).json({ user: toUserDto(user), token });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email));

  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signToken({ userId: user.id, isAdmin: user.isAdmin });
  res.json({ user: toUserDto(user), token });
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ success: true });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.userId!));

  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  res.json(toUserDto(user));
});

export { toUserDto };
export default router;
