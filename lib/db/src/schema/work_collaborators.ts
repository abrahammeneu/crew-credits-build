import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { portfolioItemsTable } from "./portfolio";
import { usersTable } from "./users";

export const workCollaboratorsTable = pgTable("work_collaborators", {
  id: serial("id").primaryKey(),
  portfolioItemId: integer("portfolio_item_id")
    .notNull()
    .references(() => portfolioItemsTable.id, { onDelete: "cascade" }),
  collaboratorUserId: integer("collaborator_user_id").references(
    () => usersTable.id,
    { onDelete: "set null" },
  ),
  collaboratorName: text("collaborator_name").notNull(),
  collaboratorRole: text("collaborator_role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
