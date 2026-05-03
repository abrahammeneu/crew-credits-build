import { relations } from "drizzle-orm";
import { usersTable } from "./users";
import { projectsTable } from "./projects";
import { creditsTable } from "./credits";
import { invitesTable } from "./invites";
import { portfolioItemsTable } from "./portfolio";
import { charactersTable } from "./characters";
import { workCollaboratorsTable } from "./work_collaborators";

export const usersRelations = relations(usersTable, ({ many }) => ({
  credits: many(creditsTable),
  invitesSent: many(invitesTable),
  portfolioItems: many(portfolioItemsTable),
  workCollaborations: many(workCollaboratorsTable),
}));

export const projectsRelations = relations(projectsTable, ({ many }) => ({
  credits: many(creditsTable),
  portfolioItems: many(portfolioItemsTable),
  characters: many(charactersTable),
}));

export const creditsRelations = relations(creditsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [creditsTable.userId],
    references: [usersTable.id],
  }),
  project: one(projectsTable, {
    fields: [creditsTable.projectId],
    references: [projectsTable.id],
  }),
}));

export const invitesRelations = relations(invitesTable, ({ one }) => ({
  sender: one(usersTable, {
    fields: [invitesTable.senderId],
    references: [usersTable.id],
  }),
}));

export const portfolioItemsRelations = relations(
  portfolioItemsTable,
  ({ one, many }) => ({
    user: one(usersTable, {
      fields: [portfolioItemsTable.userId],
      references: [usersTable.id],
    }),
    project: one(projectsTable, {
      fields: [portfolioItemsTable.projectId],
      references: [projectsTable.id],
    }),
    character: one(charactersTable, {
      fields: [portfolioItemsTable.characterId],
      references: [charactersTable.id],
    }),
    collaborators: many(workCollaboratorsTable),
  }),
);

export const charactersRelations = relations(charactersTable, ({ one, many }) => ({
  project: one(projectsTable, {
    fields: [charactersTable.projectId],
    references: [projectsTable.id],
  }),
  portfolioItems: many(portfolioItemsTable),
}));

export const workCollaboratorsRelations = relations(
  workCollaboratorsTable,
  ({ one }) => ({
    portfolioItem: one(portfolioItemsTable, {
      fields: [workCollaboratorsTable.portfolioItemId],
      references: [portfolioItemsTable.id],
    }),
    user: one(usersTable, {
      fields: [workCollaboratorsTable.collaboratorUserId],
      references: [usersTable.id],
    }),
  }),
);
