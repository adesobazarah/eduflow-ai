import { Router } from "express";
import { db, questionSetsTable, textbooksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  GenerateQuestionsBody,
  GetQuestionSetParams,
  DeleteQuestionSetParams,
  ListQuestionsQueryParams,
} from "@workspace/api-zod";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

function getTextbookContext(content: string, topic: string, maxChars = 3000): string {
  const lower = topic.toLowerCase();
  const paragraphs = content.split(/\n\n+/);
  const relevant = paragraphs.filter(p =>
    lower.split(" ").some(word => word.length > 3 && p.toLowerCase().includes(word))
  );
  const joined = relevant.join("\n\n");
  return joined.length > 0 ? joined.slice(0, maxChars) : content.slice(0, maxChars);
}

async function generateQuestions(
  subject: string,
  classLevel: string,
  topic: string,
  difficulty: string,
  mcqCount: number,
  essayCount: number,
  context: string
): Promise<Array<{ type: "mcq" | "essay"; question: string; options: string[]; answer: string; difficulty: string }>> {
  const prompt = `You are an expert Nigerian primary school examination setter for ${classLevel} students.

Subject: ${subject}
Topic: ${topic}
Difficulty: ${difficulty}
Class Level: ${classLevel}

Reference material from NERDC-approved textbook:
${context || `Content on ${topic} for ${classLevel} ${subject} students in Nigeria.`}

Generate EXACTLY ${mcqCount} multiple-choice questions AND ${essayCount} essay/theory questions.
Rules:
- Use Nigerian names (Emeka, Amina, Chidi, Fatima, Tunde, Ngozi, Adaeze, Musa)
- Use Nigerian currency (Naira ₦), Nigerian cities, Nigerian cultural contexts
- Base ALL questions strictly on the provided content
- MCQ options: A. Option, B. Option, C. Option, D. Option
- The "answer" for MCQ must match one of the options EXACTLY
- Difficulty: ${difficulty}

Respond ONLY with a valid JSON array (no markdown, no code blocks):
[
  {
    "type": "mcq",
    "question": "Question text?",
    "options": ["A. Option 1", "B. Option 2", "C. Option 3", "D. Option 4"],
    "answer": "A. Option 1",
    "difficulty": "${difficulty}"
  },
  {
    "type": "essay",
    "question": "Essay question?",
    "options": [],
    "answer": "Detailed model answer / marking scheme",
    "difficulty": "${difficulty}"
  }
]

Generate ${mcqCount} MCQ questions first, then ${essayCount} essay questions.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { maxOutputTokens: 8192, temperature: 0.3, responseMimeType: "application/json" },
  });

  const text = (response.text ?? "").trim();
  let questions;
  try {
    questions = JSON.parse(text);
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) questions = JSON.parse(match[0]);
    else throw new Error("Failed to parse AI response");
  }

  if (!Array.isArray(questions)) throw new Error("Expected array of questions");

  return questions.map((q: Record<string, unknown>) => ({
    type: (q.type === "essay" ? "essay" : "mcq") as "mcq" | "essay",
    question: String(q.question ?? ""),
    options: Array.isArray(q.options) ? q.options.map(String) : [],
    answer: String(q.answer ?? ""),
    difficulty: String(q.difficulty ?? difficulty),
  }));
}

router.get("/questions", async (req, res) => {
  const parsed = ListQuestionsQueryParams.safeParse(req.query);
  const where = [];
  if (parsed.success && parsed.data.subject) {
    where.push(eq(questionSetsTable.subject, parsed.data.subject));
  }
  if (parsed.success && parsed.data.classLevel) {
    where.push(eq(questionSetsTable.classLevel, parsed.data.classLevel));
  }
  if (parsed.success && parsed.data.difficulty) {
    where.push(eq(questionSetsTable.difficulty, parsed.data.difficulty));
  }

  const sets = await db
    .select()
    .from(questionSetsTable)
    .where(where.length ? and(...where) : undefined)
    .orderBy(questionSetsTable.createdAt);

  res.json(sets);
});

router.post("/questions", async (req, res) => {
  const parsed = GenerateQuestionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { subject, classLevel, topic, difficulty, mcqCount, essayCount, textbookId } = parsed.data;

  let context = "";
  if (textbookId) {
    const [textbook] = await db
      .select({ content: textbooksTable.content })
      .from(textbooksTable)
      .where(eq(textbooksTable.id, textbookId));
    if (textbook) {
      context = getTextbookContext(textbook.content, topic);
    }
  }

  const questions = await generateQuestions(subject, classLevel, topic, difficulty, mcqCount, essayCount, context);

  const actualMcq = questions.filter(q => q.type === "mcq").length;
  const actualEssay = questions.filter(q => q.type === "essay").length;

  const [set] = await db
    .insert(questionSetsTable)
    .values({
      subject,
      classLevel,
      topic,
      difficulty,
      mcqCount: actualMcq,
      essayCount: actualEssay,
      questions,
      textbookId: textbookId ?? null,
    })
    .returning();

  res.status(201).json(set);
});

router.get("/questions/:id", async (req, res) => {
  const parsed = GetQuestionSetParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const [set] = await db
    .select()
    .from(questionSetsTable)
    .where(eq(questionSetsTable.id, parsed.data.id));
  if (!set) {
    res.status(404).json({ error: "Question set not found" });
    return;
  }
  res.json(set);
});

router.delete("/questions/:id", async (req, res) => {
  const parsed = DeleteQuestionSetParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const deleted = await db
    .delete(questionSetsTable)
    .where(eq(questionSetsTable.id, parsed.data.id))
    .returning();
  if (!deleted.length) {
    res.status(404).json({ error: "Question set not found" });
    return;
  }
  res.status(204).send();
});

export default router;
