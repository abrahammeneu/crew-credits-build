import { db, usersTable, projectsTable, creditsTable, invitesTable } from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Create admin user
  const adminHash = await bcrypt.hash("admin123", 12);
  const [admin] = await db
    .insert(usersTable)
    .values({
      email: "admin@crewcredits.com",
      passwordHash: adminHash,
      name: "Alex Chen",
      specialty: "VFX Supervisor",
      bio: "20+ years in visual effects. Credits on Avatar, Dune, and Top Gun: Maverick.",
      location: "Los Angeles, CA",
      isAdmin: true,
      isVerified: true,
    })
    .onConflictDoNothing()
    .returning();

  if (!admin) {
    console.log("Admin already seeded, skipping...");
    return;
  }

  console.log("Admin created:", admin.id);

  // Create regular users
  const userHash = await bcrypt.hash("password123", 12);
  const [maya] = await db.insert(usersTable).values({
    email: "maya@crewcredits.com",
    passwordHash: userHash,
    name: "Maya Rodriguez",
    specialty: "Senior Character Modeler",
    bio: "Character modeling specialist with a passion for creature work.",
    location: "Vancouver, BC",
    isVerified: true,
    invitedById: admin.id,
  }).returning();

  const [james] = await db.insert(usersTable).values({
    email: "james@crewcredits.com",
    passwordHash: userHash,
    name: "James Park",
    specialty: "Lead Lighter",
    bio: "Lighting TD specializing in photoreal environments and complex lighting setups.",
    location: "London, UK",
    isVerified: false,
    invitedById: admin.id,
  }).returning();

  const [sara] = await db.insert(usersTable).values({
    email: "sara@crewcredits.com",
    passwordHash: userHash,
    name: "Sara Okonkwo",
    specialty: "FX Artist",
    bio: "Houdini FX artist specializing in destruction, fluids, and crowd simulations.",
    location: "Sydney, AU",
    isVerified: true,
    invitedById: admin.id,
  }).returning();

  console.log("Users created");

  // Create invite codes
  await db.insert(invitesTable).values([
    { inviteCode: "WELCOME2024", senderId: admin.id, status: "pending" },
    { inviteCode: "CREWBETA01", senderId: admin.id, status: "pending" },
    { inviteCode: "VFXCREW99", senderId: admin.id, status: "pending" },
    { inviteCode: "USED001", senderId: admin.id, status: "used", usedAt: new Date() },
  ]);

  console.log("Invites created");

  // Create projects
  const [dune] = await db.insert(projectsTable).values({
    title: "Dune: Part Two",
    releaseYear: 2024,
    studio: "Warner Bros. / Legendary",
    genre: "Sci-Fi",
    description: "The continuation of Paul Atreides' journey as he unites with the Fremen people to wage war against those who destroyed his family.",
  }).returning();

  const [avatar] = await db.insert(projectsTable).values({
    title: "Avatar: The Way of Water",
    releaseYear: 2022,
    studio: "Walt Disney Pictures / 20th Century",
    genre: "Sci-Fi / Fantasy",
    description: "Jake Sully and Ney'tiri have formed a family and are doing everything to stay together. However, they must leave their home and explore the regions of Pandora.",
  }).returning();

  const [topgun] = await db.insert(projectsTable).values({
    title: "Top Gun: Maverick",
    releaseYear: 2022,
    studio: "Paramount Pictures",
    genre: "Action",
    description: "After more than thirty years of service as one of the Navy's top aviators, Pete Mitchell is where he belongs, pushing the envelope as a courageous test pilot.",
  }).returning();

  const [oppie] = await db.insert(projectsTable).values({
    title: "Oppenheimer",
    releaseYear: 2023,
    studio: "Universal Pictures",
    genre: "Historical Drama",
    description: "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
  }).returning();

  const [barbie] = await db.insert(projectsTable).values({
    title: "Barbie",
    releaseYear: 2023,
    studio: "Warner Bros.",
    genre: "Comedy / Fantasy",
    description: "Barbie and Ken are having the time of their lives in the colorful and seemingly perfect world of Barbie Land.",
  }).returning();

  const [godzilla] = await db.insert(projectsTable).values({
    title: "Godzilla x Kong: The New Empire",
    releaseYear: 2024,
    studio: "Warner Bros. / Legendary",
    genre: "Action / Sci-Fi",
    description: "Two ancient titans, Godzilla and Kong, clash in an epic battle as humans unravel their intertwined origins.",
  }).returning();

  console.log("Projects created");

  // Create verified credits for Maya
  await db.insert(creditsTable).values([
    {
      userId: maya.id,
      projectId: dune.id,
      department: "Modeling",
      role: "Senior Character Modeler",
      specificContribution: "Modeled the Sandworm anatomy and Harkonnen soldier designs",
      verificationStatus: "verified",
    },
    {
      userId: maya.id,
      projectId: avatar.id,
      department: "Modeling",
      role: "Character Modeler",
      specificContribution: "Na'vi facial rigging topology and creature variations",
      verificationStatus: "verified",
    },
    {
      userId: maya.id,
      projectId: barbie.id,
      department: "Modeling",
      role: "Lead Character Modeler",
      specificContribution: "Barbie doll body variants and fashion accessory assets",
      verificationStatus: "pending",
    },
  ]);

  // Create verified credits for James
  await db.insert(creditsTable).values([
    {
      userId: james.id,
      projectId: dune.id,
      department: "Lighting",
      role: "Senior Lighting TD",
      specificContribution: "Desert environment lighting and sunset sequences",
      verificationStatus: "verified",
    },
    {
      userId: james.id,
      projectId: topgun.id,
      department: "Lighting",
      role: "Lighting Artist",
      specificContribution: "Aerial dogfight composite lighting",
      verificationStatus: "verified",
    },
    {
      userId: james.id,
      projectId: oppie.id,
      department: "Lighting",
      role: "Lead Lighter",
      specificContribution: "Trinity test explosion lighting simulation",
      verificationStatus: "pending",
    },
  ]);

  // Create verified credits for Sara
  await db.insert(creditsTable).values([
    {
      userId: sara.id,
      projectId: avatar.id,
      department: "FX",
      role: "FX Technical Director",
      specificContribution: "Pandora bioluminescent water simulation and creature fluid effects",
      verificationStatus: "verified",
    },
    {
      userId: sara.id,
      projectId: godzilla.id,
      department: "FX",
      role: "Lead FX Artist",
      specificContribution: "Titan battle destruction sims and city collapse sequences",
      verificationStatus: "verified",
    },
    {
      userId: sara.id,
      projectId: oppie.id,
      department: "FX",
      role: "FX Artist",
      specificContribution: "Atomic bomb explosion fluid and particle simulations",
      verificationStatus: "verified",
    },
  ]);

  // Admin credits
  await db.insert(creditsTable).values([
    {
      userId: admin.id,
      projectId: dune.id,
      department: "VFX",
      role: "VFX Supervisor",
      specificContribution: "Overall VFX supervision and technical direction",
      verificationStatus: "verified",
    },
    {
      userId: admin.id,
      projectId: topgun.id,
      department: "VFX",
      role: "VFX Supervisor",
      verificationStatus: "verified",
    },
  ]);

  console.log("Credits created");
  console.log("\n=== SEED COMPLETE ===");
  console.log("Admin login: admin@crewcredits.com / admin123");
  console.log("User login: maya@crewcredits.com / password123");
  console.log("Invite code: WELCOME2024");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
