import { useRoute, Link } from "wouter";
import { useGetQuestionSet, getGetQuestionSetQueryKey, useDeleteQuestionSet, getListQuestionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ArrowLeft, Trash2, Copy, CheckCircle, HelpCircle, BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { format } from "date-fns";

const difficultyColor: Record<string, string> = {
  Easy: "bg-green-100 text-green-700 border-green-200",
  Medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  Hard: "bg-red-100 text-red-700 border-red-200",
};

export default function QuestionSetDetail() {
  const [, params] = useRoute("/questions/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [copied, setCopied] = useState(false);

  const set = useGetQuestionSet(id, { query: { enabled: !!id, queryKey: getGetQuestionSetQueryKey(id) } });
  const remove = useDeleteQuestionSet();

  function handleDelete() {
    remove.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Question set deleted" });
        queryClient.invalidateQueries({ queryKey: getListQuestionsQueryKey() });
        setLocation("/questions");
      },
    });
  }

  function handleCopy() {
    if (!set.data) return;
    const d = set.data;
    const mcqs = d.questions.filter(q => q.type === "mcq");
    const essays = d.questions.filter(q => q.type === "essay");

    const lines: string[] = [
      `QUESTION BANK: ${d.topic.toUpperCase()}`,
      `Subject: ${d.subject}`,
      `Class: ${d.classLevel}`,
      `Difficulty: ${d.difficulty}`,
      "",
    ];

    if (mcqs.length) {
      lines.push("SECTION A: MULTIPLE CHOICE QUESTIONS", "");
      mcqs.forEach((q, i) => {
        lines.push(`${i + 1}. ${q.question}`);
        q.options.forEach(opt => lines.push(`   ${opt}`));
        lines.push(`   Answer: ${q.answer}`, "");
      });
    }

    if (essays.length) {
      lines.push("SECTION B: ESSAY / THEORY QUESTIONS", "");
      essays.forEach((q, i) => {
        lines.push(`${i + 1}. ${q.question}`);
        lines.push(`   Model Answer: ${q.answer}`, "");
      });
    }

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      toast({ title: "Question bank copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    });
  }

  if (set.isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="space-y-4 mt-6">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      </div>
    );
  }

  if (set.error || !set.data) {
    return (
      <div className="p-6 md:p-8 max-w-3xl mx-auto text-center py-16">
        <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-foreground font-medium">Question set not found</p>
        <Link href="/questions">
          <Button variant="outline" className="mt-4">Back to Question Bank</Button>
        </Link>
      </div>
    );
  }

  const d = set.data;
  const mcqs = d.questions.filter(q => q.type === "mcq");
  const essays = d.questions.filter(q => q.type === "essay");

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link href="/questions">
          <Button variant="ghost" size="icon" data-testid="button-back" className="rounded-xl mt-0.5">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-foreground truncate">{d.topic}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge variant="secondary">{d.subject}</Badge>
            <Badge variant="outline">{d.classLevel}</Badge>
            <span className={`text-xs px-2 py-1 rounded-full font-medium border ${difficultyColor[d.difficulty] ?? "bg-muted text-muted-foreground"}`}>
              {d.difficulty}
            </span>
            <Badge variant="outline">{d.mcqCount} MCQ</Badge>
            <Badge variant="outline">{d.essayCount} Essay</Badge>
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

      {/* MCQ Section */}
      {mcqs.length > 0 && (
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-xs font-bold text-primary">A</span>
              </div>
              Section A: Multiple Choice Questions ({mcqs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {mcqs.map((q, i) => (
              <div key={i} data-testid={`mcq-${i}`} className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold mr-2">{i + 1}</span>
                  {q.question}
                </p>
                <div className="pl-7 space-y-1">
                  {q.options.map((opt, j) => (
                    <div
                      key={j}
                      className={`flex items-start gap-2 px-3 py-2 rounded-lg text-sm ${opt === q.answer ? "bg-green-50 border border-green-200 font-medium text-green-800" : "bg-muted/40"}`}
                    >
                      <span className={`font-medium ${opt === q.answer ? "text-green-700" : "text-muted-foreground"}`}>{opt.charAt(0)}.</span>
                      <span>{opt.slice(3)}</span>
                      {opt === q.answer && (
                        <CheckCircle className="w-3.5 h-3.5 text-green-600 ml-auto flex-shrink-0 mt-0.5" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Essay Section */}
      {essays.length > 0 && (
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-accent flex items-center justify-center">
                <span className="text-xs font-bold text-accent-foreground">B</span>
              </div>
              Section B: Essay / Theory Questions ({essays.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {essays.map((q, i) => (
              <div key={i} data-testid={`essay-${i}`} className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent text-accent-foreground text-xs font-bold mr-2">{i + 1}</span>
                  {q.question}
                </p>
                <div className="pl-7">
                  <div className="px-4 py-3 rounded-xl bg-muted/50 border border-border">
                    <div className="flex items-center gap-1.5 mb-2">
                      <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Model Answer</span>
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">{q.answer}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
