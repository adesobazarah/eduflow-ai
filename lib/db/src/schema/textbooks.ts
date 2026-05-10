import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const textbooksTable = pgTable("textbooks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  classLevel: text("class_level").notNull(),
  content: text("content").notNull(),
  chunkCount: integer("chunk_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTextbookSchema = createInsertSchema(textbooksTable).omit({ id: true, createdAt: true });
export type InsertTextbook = z.infer<typeof insertTextbookSchema>;
export type Textbook = typeof textbooksTable.$inferSelect;
