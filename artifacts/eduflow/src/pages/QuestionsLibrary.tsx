import { Link } from "wouter";
import { useListQuestions, getListQuestionsQueryKey, useDeleteQuestionSet } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { HelpCircle, Plus, Trash2, Clock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

const SUBJECTS = [
  "Basic Science", "English Language", "Social Studies", "Mathematics",
  "Basic Technology", "Cultural and Creative Arts", "Civic Education",
  "Agricultural Science", "Physical and Health Education", "Religious and National Values",
];
const CLASS_LEVELS = ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5", "Primary 6"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const difficultyColor: Record<string, string> = {
  Easy: "bg-green-100 text-green-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Hard: "bg-red-100 text-red-700",
};

export default function QuestionsLibrary() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState<string>("");
  const [classLevel, setClassLevel] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("");

  const params = {
    ...(subject ? { subject } : {}),
    ...(classLevel ? { classLevel } : {}),
    ...(difficulty ? { difficulty } : {}),
  };

  const sets = useListQuestions(params, {
    query: { queryKey: getListQuestionsQueryKey(params) },
  });
  const remove = useDeleteQuestionSet();

  function handleDelete(e: React.MouseEvent, id: number) {
    e.preventDefault();
    e.stopPropagation();
    remove.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Question set deleted" });
        queryClient.invalidateQueries({ queryKey: getListQuestionsQueryKey() });
      },
    });
  }

  const filtered = sets.data?.filter(s =>
    !search || s.topic.toLowerCase().includes(search.toLowerCase()) ||
    s.subject.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Question Bank Library</h1>
          <p className="text-muted-foreground mt-1">All your AI-generated NERDC-aligned question sets.</p>
        </div>
        <Link href="/questions/generate">
          <Button data-testid="button-generate" className="gap-2">
            <Plus className="w-4 h-4" />
            Generate Questions
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search"
            placeholder="Search by topic or subject..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={subject || "all"} onValueChange={v => setSubject(v === "all" ? "" : v)}>
          <SelectTrigger data-testid="select-subject" className="w-full sm:w-48">
            <SelectValue placeholder="All subjects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Subjects</SelectItem>
            {SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={classLevel || "all"} onValueChange={v => setClassLevel(v === "all" ? "" : v)}>
          <SelectTrigger data-testid="select-class" className="w-full sm:w-40">
            <SelectValue placeholder="All classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {CLASS_LEVELS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={difficulty || "all"} onValueChange={v => setDifficulty(v === "all" ? "" : v)}>
          <SelectTrigger data-testid="select-difficulty" className="w-full sm:w-36">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            {DIFFICULTIES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {sets.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : !filtered.length ? (
        <div className="text-center py-16 border border-dashed border-border rounded-2xl">
          <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-foreground font-medium">No question sets found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {search || subject || classLevel || difficulty ? "Try adjusting your filters." : "Generate your first question bank to get started."}
          </p>
          {!search && !subject && !classLevel && !difficulty && (
            <Link href="/questions/generate">
              <Button className="mt-4 gap-2">
                <Plus className="w-4 h-4" />
                Generate First Question Bank
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((set) => (
            <Link key={set.id} href={`/questions/${set.id}`}>
              <div
                data-testid={`question-set-${set.id}`}
                className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/30 cursor-pointer transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center flex-shrink-0">
                  <HelpCircle className="w-5 h-5 text-accent-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{set.topic}</p>
                  <div className="flex gap-2 mt-1 flex-wrap items-center">
                    <Badge variant="secondary" className="text-xs">{set.subject}</Badge>
                    <Badge variant="outline" className="text-xs">{set.classLevel}</Badge>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColor[set.difficulty] ?? "bg-muted text-muted-foreground"}`}>
                      {set.difficulty}
                    </span>
                    <span className="text-xs text-muted-foreground">{set.mcqCount} MCQ · {set.essayCount} Essay</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {formatDistanceToNow(new Date(set.createdAt), { addSuffix: true })}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid={`button-delete-${set.id}`}
                    onClick={(e) => handleDelete(e, set.id)}
                    disabled={remove.isPending}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          {filtered.length} question set{filtered.length !== 1 ? "s" : ""}
        </p>
      )}
    </div>
  );
}
