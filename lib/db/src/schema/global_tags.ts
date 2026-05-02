import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const globalTagsTable = pgTable("global_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category"),
  usageCount: integer("usage_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type GlobalTag = typeof globalTagsTable.$inferSelect;
