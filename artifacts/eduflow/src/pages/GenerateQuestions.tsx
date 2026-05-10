import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGenerateQuestions, useListTextbooks, getListTextbooksQueryKey, getListQuestionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Sparkles, HelpCircle, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const SUBJECTS = [
  "Basic Science", "English Language", "Social Studies", "Mathematics",
  "Basic Technology", "Cultural and Creative Arts", "Civic Education",
  "Agricultural Science", "Physical and Health Education", "Religious and National Values",
];
const CLASS_LEVELS = ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5", "Primary 6"];
const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const schema = z.object({
  subject: z.string().min(1, "Subject is required"),
  classLevel: z.string().min(1, "Class level is required"),
  topic: z.string().min(2, "Topic is required"),
  difficulty: z.string().min(1, "Difficulty is required"),
  mcqCount: z.coerce.number().int().min(1).max(30).default(10),
  essayCount: z.coerce.number().int().min(0).max(20).default(5),
  textbookId: z.coerce.number().optional().nullable(),
});
type FormValues = z.infer<typeof schema>;

export default function GenerateQuestions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const textbooks = useListTextbooks({ query: { queryKey: getListTextbooksQueryKey() } });
  const generate = useGenerateQuestions();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { subject: "", classLevel: "", topic: "", difficulty: "Medium", mcqCount: 10, essayCount: 5, textbookId: null },
  });

  function onSubmit(values: FormValues) {
    generate.mutate({
      data: {
        subject: values.subject,
        classLevel: values.classLevel,
        topic: values.topic,
        difficulty: values.difficulty,
        mcqCount: values.mcqCount,
        essayCount: values.essayCount,
        textbookId: values.textbookId ?? undefined,
      },
    }, {
      onSuccess: (set) => {
        toast({ title: "Question bank generated successfully!" });
        queryClient.invalidateQueries({ queryKey: getListQuestionsQueryKey() });
        setLocation(`/questions/${set.id}`);
      },
      onError: () => {
        toast({ title: "Failed to generate questions. Please try again.", variant: "destructive" });
      },
    });
  }

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/questions">
          <Button variant="ghost" size="icon" data-testid="button-back" className="rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Generate Question Bank</h1>
          <p className="text-muted-foreground mt-0.5">AI will generate MCQ and essay questions based on the NERDC curriculum.</p>
        </div>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="w-4 h-4 text-accent-foreground" />
            Question Details
          </CardTitle>
          <CardDescription>Specify what questions to generate. A textbook improves accuracy.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-subject">
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="classLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Class Level</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-class-level">
                            <SelectValue placeholder="Select class" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CLASS_LEVELS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="topic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topic</FormLabel>
                    <FormControl>
                      <Input data-testid="input-topic" placeholder="e.g. Living and Non-Living Things" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Difficulty Level</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-difficulty">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DIFFICULTIES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="mcqCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>MCQ Questions</FormLabel>
                      <FormControl>
                        <Input data-testid="input-mcq-count" type="number" min={1} max={30} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="essayCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Essay Questions</FormLabel>
                      <FormControl>
                        <Input data-testid="input-essay-count" type="number" min={0} max={20} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="textbookId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reference Textbook (optional)</FormLabel>
                    <Select
                      onValueChange={v => field.onChange(v === "none" ? null : Number(v))}
                      value={field.value?.toString() ?? "none"}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-textbook">
                          <SelectValue placeholder="Select textbook (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No textbook — use general AI knowledge</SelectItem>
                        {textbooks.data?.map(t => (
                          <SelectItem key={t.id} value={t.id.toString()}>
                            {t.title} ({t.classLevel})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>Questions will be grounded in this textbook's content.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={generate.isPending}
                data-testid="button-generate"
                className="w-full gap-2 h-11"
              >
                {generate.isPending ? (
                  <>
                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Generating with AI — this may take 20-40 seconds...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Questions
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
