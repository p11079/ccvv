import { pgTable, text, timestamp, integer, boolean, doublePrecision, serial } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Users Table
export const users = pgTable("users", {
  id: text("id").primaryKey(), // Custom ID e.g. 'usr_1001' or Firebase UID
  name: text("name").notNull(),
  email: text("email").notNull(),
  avatarUrl: text("avatar_url").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 2. Decisions Table
export const decisions = pgTable("decisions", {
  id: text("id").primaryKey(), // Custom ID e.g. 'dec_1'
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  question: text("question").notNull(),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 3. Verdicts Table
export const verdicts = pgTable("verdicts", {
  id: serial("id").primaryKey(),
  decisionId: text("decision_id").references(() => decisions.id, { onDelete: "cascade" }).notNull().unique(),
  finalVerdict: text("final_verdict").notNull(),
  confidence: doublePrecision("confidence").notNull(),
  cautionNote: text("caution_note"),
  clarifyingQuestion: text("clarifying_question"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 4. Perspectives Table
export const perspectives = pgTable("perspectives", {
  id: serial("id").primaryKey(),
  verdictId: integer("verdict_id").references(() => verdicts.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(), // 'Logic', 'Risk', 'Human', 'Growth'
  summary: text("summary").notNull(),
  advice: text("advice").notNull(),
  risk: text("risk").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 5. Feedback Table
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  decisionId: text("decision_id").references(() => decisions.id, { onDelete: "cascade" }).notNull().unique(),
  helpful: boolean("helpful"),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 6. Sessions Table
export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  token: text("token").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 7. Settings Table
export const settings = pgTable("settings", {
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).primaryKey(),
  privacyMode: boolean("privacy_mode").default(true).notNull(),
  themeColor: text("theme_color").default("deep-forest").notNull(),
  confirmOnReset: boolean("confirm_on_reset").default(true).notNull(),
  notificationsEnabled: boolean("notifications_enabled").default(false).notNull(),
});

// 8. Journal Notes Table (Daily personal reflections separate from decisions)
export const journalNotes = pgTable("journal_notes", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  mood: text("mood"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// --- Relations Definitions ---

export const usersRelations = relations(users, ({ many, one }) => ({
  decisions: many(decisions),
  journalNotes: many(journalNotes),
  sessions: many(sessions),
  settings: one(settings, {
    fields: [users.id],
    references: [settings.userId],
  }),
}));

export const journalNotesRelations = relations(journalNotes, ({ one }) => ({
  user: one(users, {
    fields: [journalNotes.userId],
    references: [users.id],
  }),
}));

export const decisionsRelations = relations(decisions, ({ one, many }) => ({
  user: one(users, {
    fields: [decisions.userId],
    references: [users.id],
  }),
  verdict: one(verdicts, {
    fields: [decisions.id],
    references: [verdicts.decisionId],
  }),
  feedback: one(feedback, {
    fields: [decisions.id],
    references: [feedback.decisionId],
  }),
}));

export const verdictsRelations = relations(verdicts, ({ one, many }) => ({
  decision: one(decisions, {
    fields: [verdicts.decisionId],
    references: [decisions.id],
  }),
  perspectives: many(perspectives),
}));

export const perspectivesRelations = relations(perspectives, ({ one }) => ({
  verdict: one(verdicts, {
    fields: [perspectives.verdictId],
    references: [verdicts.id],
  }),
}));

export const feedbackRelations = relations(feedback, ({ one }) => ({
  decision: one(decisions, {
    fields: [feedback.decisionId],
    references: [decisions.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const settingsRelations = relations(settings, ({ one }) => ({
  user: one(users, {
    fields: [settings.userId],
    references: [users.id],
  }),
}));
