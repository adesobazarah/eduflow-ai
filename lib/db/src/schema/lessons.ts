import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const lessonsTable = pgTable("lessons", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  classLevel: text("class_level").notNull(),
  topic: text("topic").notNull(),
  week: integer("week"),
  durationMinutes: integer("duration_minutes").notNull().default(40),
  previousKnowledge: text("previous_knowledge").notNull().default(""),
  objectives: text("objectives").notNull().default(""),
  instructionalMaterials: text("instructional_materials").notNull().default(""),
  presentationSteps: text("presentation_steps").notNull().default(""),
  evaluation: text("evaluation").notNull().default(""),
  assignment: text("assignment").notNull().default(""),
  textbookId: integer("textbook_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertLessonSchema = createInsertSchema(lessonsTable).omit({ id: true, createdAt: true });
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type Lesson = typeof lessonsTable.$inferSelect;
