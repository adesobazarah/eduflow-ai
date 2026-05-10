import { Router } from "express";
import { db, textbooksTable, lessonsTable, questionSetsTable } from "@workspace/db";
import { sql, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (_req, res) => {
  const [[{ totalTextbooks }], [{ totalLessons }], [{ totalQuestionSets }]] = await Promise.all([
    db.select({ totalTextbooks: sql<number>`count(*)::int` }).from(textbooksTable),
    db.select({ totalLessons: sql<number>`count(*)::int` }).from(lessonsTable),
    db.select({ totalQuestionSets: sql<number>`count(*)::int` }).from(questionSetsTable),
  ]);

  const subjectLessons = await db
    .select({
      subject: lessonsTable.subject,
      count: sql<number>`count(*)::int`,
    })
    .from(lessonsTable)
    .groupBy(lessonsTable.subject);

  const subjectQuestions = await db
    .select({
      subject: questionSetsTable.subject,
      count: sql<number>`count(*)::int`,
    })
    .from(questionSetsTable)
    .groupBy(questionSetsTable.subject);

  const subjects = new Set([
    ...subjectLessons.map(r => r.subject),
    ...subjectQuestions.map(r => r.subject),
  ]);

  const subjectBreakdown = Array.from(subjects).map(subject => ({
    subject,
    lessonCount: subjectLessons.find(r => r.subject === subject)?.count ?? 0,
    questionSetCount: subjectQuestions.find(r => r.subject === subject)?.count ?? 0,
  }));

  res.json({
    totalTextbooks,
    totalLessons,
    totalQuestionSets,
    subjectBreakdown,
  });
});

router.get("/dashboard/recent", async (_req, res) => {
  const [recentLessons, recentQuestionSets] = await Promise.all([
    db.select().from(lessonsTable).orderBy(desc(lessonsTable.createdAt)).limit(5),
    db.select().from(questionSetsTable).orderBy(desc(questionSetsTable.createdAt)).limit(5),
  ]);

  res.json({ recentLessons, recentQuestionSets });
});

export default router;
