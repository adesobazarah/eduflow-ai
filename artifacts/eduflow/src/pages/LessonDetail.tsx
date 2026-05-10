import { useRoute, Link } from "wouter";
import { useGetLesson, getGetLessonQueryKey, useDeleteLesson, getListLessonsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, Trash2, Copy, Printer, FileText, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { format } from "date-fns";

function Section({ title, content, stepNumber }: { title: string; content: string; stepNumber?: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {stepNumber && (
          <span className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground flex-shrink-0">
            {stepNumber}
          </span>
        )}
        <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">{title}</h3>
      </div>
      <div className="pl-0 text-sm text-foreground leading-relaxed whitespace-pre-wrap bg-muted/40 rounded-xl p-4 border border-border">
        {content || <span className="text-muted-foreground italic">Not provided</span>}
      </div>
    </div>
  );
}

function StepSection({ title, stepsText }: { title: string; stepsText: string }) {
  const steps = stepsText.split(/Step \d+:/i).filter(Boolean);
  const stepTitles = stepsText.match(/Step \d+:[^\n]*/gi) ?? [];

  if (steps.length <= 1) {
    return <Section title={title} content={stepsText} />;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">{title}</h3>
      <div className="space-y-3">
        {stepTitles.map((stepTitle, i) => (
          <div key={i} className="rounded-xl border border-border overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/10">
              <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="text-xs font-semibold text-primary">{stepTitle.replace(/Step \d+:/i, "").trim()}</span>
            </div>
            <div className="px-4 py-3 text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {steps[i + 1]?.trim() ?? ""}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LessonDetail() {
  const [, params] = useRoute("/lessons/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [copied, setCopied] = useState(false);

  const lesson = useGetLesson(id, { query: { enabled: !!id, queryKey: getGetLessonQueryKey(id) } });
  const remove = useDeleteLesson();

  function handleDelete() {
    remove.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Lesson note deleted" });
        queryClient.invalidateQueries({ queryKey: getListLessonsQueryKey() });
        setLocation("/lessons");
      },
    });
  }

  function handleCopy() {
    if (!lesson.data) return;
    const d = lesson.data;
    const text = `LESSON NOTE
Subject: ${d.subject}
Class: ${d.classLevel}
Topic: ${d.topic}
${d.week ? `Week: ${d.week}` : ""}
Duration: ${d.durationMinutes} minutes

PREVIOUS KNOWLEDGE
${d.previousKnowledge}

OBJECTIVES
${d.objectives}

INSTRUCTIONAL MATERIALS
${d.instructionalMaterials}

PRESENTATION STEPS
${d.presentationSteps}

EVALUATION
${d.evaluation}

ASSIGNMENT
${d.assignment}`;

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast({ title: "Lesson note copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handlePrint() {
    window.print();
  }

  if (lesson.isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="space-y-4 mt-6">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  if (lesson.error || !lesson.data) {
    return (
      <div className="p-6 md:p-8 max-w-3xl mx-auto text-center py-16">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-foreground font-medium">Lesson note not found</p>
        <Link href="/lessons">
          <Button variant="outline" className="mt-4">Back to Lessons</Button>
        </Link>
      </div>
    );
  }

  const d = lesson.data;

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6 print:p-4">
      {/* Header */}
      <div className="flex items-start gap-3 print:hidden">
        <Link href="/lessons">
          <Button variant="ghost" size="icon" data-testid="button-back" className="rounded-xl mt-0.5">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground truncate">{d.topic}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge variant="secondary">{d.subject}</Badge>
            <Badge variant="outline">{d.classLevel}</Badge>
            {d.week && <Badge variant="outline">Week {d.week}</Badge>}
            <Badge variant="outline">{d.durationMinutes} mins</Badge>
            <span className="text-xs text-muted-foreground self-center">
              {format(new Date(d.createdAt), "dd MMM yyyy")}
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            data-testid="button-copy"
            onClick={handleCopy}
            className="gap-1.5"
          >
            {copied ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            data-testid="button-print"
            onClick={handlePrint}
            className="gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-testid="button-delete"
            onClick={handleDelete}
            disabled={remove.isPending}
            className="text-destructive hover:text-destructive gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </div>

      {/* Print header */}
      <div className="hidden print:block">
        <h1 className="text-xl font-bold">{d.topic}</h1>
        <p className="text-sm">{d.subject} · {d.classLevel}{d.week ? ` · Week ${d.week}` : ""} · {d.durationMinutes} minutes</p>
      </div>

      {/* Content */}
      <Card className="border-border shadow-sm print:shadow-none print:border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Lesson Note</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Section title="Previous Knowledge" content={d.previousKnowledge} />
          <div className="border-t border-border" />
          <Section title="Objectives" content={d.objectives} />
          <div className="border-t border-border" />
          <Section title="Instructional Materials" content={d.instructionalMaterials} />
          <div className="border-t border-border" />
          <StepSection title="5-Step Presentation" stepsText={d.presentationSteps} />
          <div className="border-t border-border" />
          <Section title="Evaluation Questions" content={d.evaluation} />
          <div className="border-t border-border" />
          <Section title="Assignment" content={d.assignment} />
        </CardContent>
      </Card>
    </div>
  );
}
