import { Router } from "express";
import { db, lessonsTable, textbooksTable } from "@workspace/db";
import { eq, and, isNull, or } from "drizzle-orm";
import {
  GenerateLessonBody,
  GetLessonParams,
  DeleteLessonParams,
  ListLessonsQueryParams,
} from "@workspace/api-zod";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

const SUBJECTS = [
  "Basic Science", "English Language", "Social Studies", "Mathematics",
  "Basic Technology", "Cultural and Creative Arts", "Civic Education",
  "Agricultural Science", "Physical and Health Education", "Religious and National Values",
];
const CLASS_LEVELS = ["Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6"];

async function generateLessonNote(
  subject: string,
  classLevel: string,
  topic: string,
  week: number | null | undefined,
  durationMinutes: number,
  context: string
): Promise<{
  previousKnowledge: string;
  objectives: string;
  instructionalMaterials: string;
  presentationSteps: string;
  evaluation: string;
  assignment: string;
}> {
  const weekLine = week ? `Week: ${week}` : "";
  const prompt = `You are an expert Nigerian primary school educator preparing lesson notes following the NERDC curriculum.

Subject: ${subject}
Topic: ${topic}
Class Level: ${classLevel}
${weekLine}
Duration: ${durationMinutes} minutes

Reference material from NERDC-approved textbook:
${context || `Lesson on ${topic} for ${classLevel} ${subject} pupils in Nigeria.`}

Generate a complete lesson note using the Nigerian 5-Step Teaching Format.
Use Nigerian examples, names (Emeka, Amina, Chidi, Fatima, Tunde, Ngozi), Naira (₦), Nigerian cities and cultural contexts.

Respond ONLY with a valid JSON object (no markdown, no code blocks):
{
  "previousKnowledge": "What pupils already know related to this topic (2-3 sentences)",
  "objectives": "By the end of this lesson, pupils should be able to: [list 3-4 measurable objectives]",
  "instructionalMaterials": "List of materials needed relevant to Nigerian classroom context",
  "presentationSteps": "Step 1: Introduction — engage prior knowledge\\nStep 2: Development — explain with Nigerian examples\\nStep 3: Practice — class activities\\nStep 4: Application — relate to Nigerian daily life\\nStep 5: Summary — recap key points. Be detailed for each step.",
  "evaluation": "5-7 short evaluation questions using Nigerian names and contexts.",
  "assignment": "2-3 homework exercises using Nigerian contexts."
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { maxOutputTokens: 8192, temperature: 0.4, responseMimeType: "application/json" },
  });

  const text = (response.text ?? "").trim();
  try {
    const parsed = JSON.parse(text);
    return {
      previousKnowledge: parsed.previousKnowledge ?? "",
      objectives: parsed.objectives ?? "",
      instructionalMaterials: parsed.instructionalMaterials ?? "",
      presentationSteps: parsed.presentationSteps ?? "",
      evaluation: parsed.evaluation ?? "",
      assignment: parsed.assignment ?? "",
    };
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        previousKnowledge: parsed.previousKnowledge ?? "",
        objectives: parsed.objectives ?? "",
        instructionalMaterials: parsed.instructionalMaterials ?? "",
        presentationSteps: parsed.presentationSteps ?? "",
        evaluation: parsed.evaluation ?? "",
        assignment: parsed.assignment ?? "",
      };
    }
    throw new Error("Failed to parse AI response");
  }
}

function getTextbookContext(content: string, topic: string, maxChars = 3000): string {
  const lower = topic.toLowerCase();
  const paragraphs = content.split(/\n\n+/);
  const relevant = paragraphs.filter(p =>
    lower.split(" ").some(word => word.length > 3 && p.toLowerCase().includes(word))
  );
  const joined = relevant.join("\n\n");
  return joined.length > 0 ? joined.slice(0, maxChars) : content.slice(0, maxChars);
}

router.get("/lessons", async (req, res) => {
  const parsed = ListLessonsQueryParams.safeParse(req.query);
  const where = [];
  if (parsed.success && parsed.data.subject) {
    where.push(eq(lessonsTable.subject, parsed.data.subject));
  }
  if (parsed.success && parsed.data.classLevel) {
    where.push(eq(lessonsTable.classLevel, parsed.data.classLevel));
  }

  const lessons = await db
    .select()
    .from(lessonsTable)
    .where(where.length ? and(...where) : undefined)
    .orderBy(lessonsTable.createdAt);

  res.json(lessons);
});

router.post("/lessons", async (req, res) => {
  const parsed = GenerateLessonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { subject, classLevel, topic, week, durationMinutes, textbookId } = parsed.data;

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

  const generated = await generateLessonNote(subject, classLevel, topic, week, durationMinutes, context);

  const [lesson] = await db
    .insert(lessonsTable)
    .values({
      subject,
      classLevel,
      topic,
      week: week ?? null,
      durationMinutes,
      textbookId: textbookId ?? null,
      ...generated,
    })
    .returning();

  res.status(201).json(lesson);
});

router.get("/lessons/:id", async (req, res) => {
  const parsed = GetLessonParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const [lesson] = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.id, parsed.data.id));
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }
  res.json(lesson);
});

router.delete("/lessons/:id", async (req, res) => {
  const parsed = DeleteLessonParams.safeParse({ id: req.params.id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const deleted = await db
    .delete(lessonsTable)
    .where(eq(lessonsTable.id, parsed.data.id))
    .returning();
  if (!deleted.length) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }
  res.status(204).send();
});

export { SUBJECTS, CLASS_LEVELS };
export default router;
