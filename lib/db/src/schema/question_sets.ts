import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const questionSetsTable = pgTable("question_sets", {
  id: serial("id").primaryKey(),
  subject: text("subject").notNull(),
  classLevel: text("class_level").notNull(),
  topic: text("topic").notNull(),
  difficulty: text("difficulty").notNull(),
  mcqCount: integer("mcq_count").notNull().default(0),
  essayCount: integer("essay_count").notNull().default(0),
  questions: jsonb("questions").notNull().$type<Array<{
    type: "mcq" | "essay";
    question: string;
    options: string[];
    answer: string;
    difficulty: string;
  }>>(),
  textbookId: integer("textbook_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertQuestionSetSchema = createInsertSchema(questionSetsTable).omit({ id: true, createdAt: true });
export type InsertQuestionSet = z.infer<typeof insertQuestionSetSchema>;
export type QuestionSet = typeof questionSetsTable.$inferSelect;
