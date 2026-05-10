import { Router } from "express";
import { db, textbooksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateTextbookBody,
  DeleteTextbookParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/textbooks", async (req, res) => {
  const textbooks = await db
    .select({
      id: textbooksTable.id,
      title: textbooksTable.title,
      subject: textbooksTable.subject,
      classLevel: textbooksTable.classLevel,
      chunkCount: textbooksTable.chunkCount,
      createdAt: textbooksTable.createdAt,
    })
    .from(textbooksTable)
    .orderBy(textbooksTable.createdAt);
  res.json(textbooks);
});

router.post("/textbooks", async (req, res) => {
  const parsed = CreateTextbookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { title, subject, classLevel, content } = parsed.data;

  const words = content.split(/\s+/).length;
  const chunkCount = Math.ceil(words / 100);

  const [textbook] = await db
    .insert(textbooksTable)
    .values({ title, subject, classLevel, content, chunkCount })
    .returning();

  res.status(201).json({
    id: textbook.id,
    title: textbook.title,
    subject: textbook.subject,
    classLevel: textbook.classLevel,
    chunkCount: textbook.chunkCount,
    createdAt: textbook.createdAt,
  });
});

router.delete("/textbooks/:id", async (req, res) => {
  const parsed = DeleteTextbookParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const deleted = await db
    .delete(textbooksTable)
    .where(eq(textbooksTable.id, parsed.data.id))
    .returning();
  if (!deleted.length) {
    res.status(404).json({ error: "Textbook not found" });
    return;
  }
  res.status(204).send();
});

export default router;
