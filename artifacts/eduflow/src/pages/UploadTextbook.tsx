import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useListTextbooks, getListTextbooksQueryKey, useCreateTextbook, useDeleteTextbook } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, Trash2, BookOpen, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const SUBJECTS = [
  "Basic Science", "English Language", "Social Studies", "Mathematics",
  "Basic Technology", "Cultural and Creative Arts", "Civic Education",
  "Agricultural Science", "Physical and Health Education", "Religious and National Values",
];
const CLASS_LEVELS = ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5", "Primary 6"];

const schema = z.object({
  title: z.string().min(2, "Title is required"),
  subject: z.string().min(1, "Subject is required"),
  classLevel: z.string().min(1, "Class level is required"),
  content: z.string().min(100, "Please paste at least 100 characters of textbook content"),
});
type FormValues = z.infer<typeof schema>;

export default function UploadTextbook() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const textbooks = useListTextbooks({ query: { queryKey: getListTextbooksQueryKey() } });
  const create = useCreateTextbook();
  const remove = useDeleteTextbook();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", subject: "", classLevel: "", content: "" },
  });

  function onSubmit(values: FormValues) {
    create.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Textbook uploaded successfully" });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListTextbooksQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to upload textbook", variant: "destructive" });
      },
    });
  }

  function handleDelete(id: number) {
    remove.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Textbook deleted" });
        queryClient.invalidateQueries({ queryKey: getListTextbooksQueryKey() });
      },
    });
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Upload Textbook</h1>
        <p className="text-muted-foreground mt-1">Paste NERDC-approved textbook content to use as reference for lesson notes and questions.</p>
      </div>

      {/* Upload Form */}
      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="w-4 h-4 text-primary" />
            Add Textbook Content
          </CardTitle>
          <CardDescription>Paste the text content of your NERDC-approved textbook below.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Textbook Title</FormLabel>
                      <FormControl>
                        <Input data-testid="input-title" placeholder="e.g. Primary 4 Basic Science" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Textbook Content</FormLabel>
                    <FormControl>
                      <Textarea
                        data-testid="textarea-content"
                        placeholder="Paste the textbook text content here. The more content you provide, the more accurate the AI-generated lesson notes and questions will be."
                        className="min-h-[240px] font-mono text-sm"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-start gap-3 p-3 rounded-xl bg-accent/60 border border-accent-border">
                <AlertCircle className="w-4 h-4 text-accent-foreground mt-0.5 flex-shrink-0" />
                <p className="text-xs text-accent-foreground">
                  Only paste textbook content from NERDC-approved materials. The AI will use this content to ground lesson notes and questions in the correct curriculum.
                </p>
              </div>

              <Button
                type="submit"
                disabled={create.isPending}
                data-testid="button-upload"
                className="gap-2"
              >
                {create.isPending ? (
                  <>
                    <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload Textbook
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Existing Textbooks */}
      <div>
        <h2 className="text-base font-semibold text-foreground mb-3">Uploaded Textbooks</h2>
        {textbooks.isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : !textbooks.data?.length ? (
          <div className="text-center py-12 border border-dashed border-border rounded-2xl">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No textbooks uploaded yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Upload your first NERDC textbook above.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {textbooks.data.map((book) => (
              <div
                key={book.id}
                data-testid={`textbook-${book.id}`}
                className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{book.title}</p>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <Badge variant="secondary" className="text-xs">{book.subject}</Badge>
                    <Badge variant="outline" className="text-xs">{book.classLevel}</Badge>
                    <span className="text-xs text-muted-foreground">{book.chunkCount} sections</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  data-testid={`button-delete-textbook-${book.id}`}
                  onClick={() => handleDelete(book.id)}
                  disabled={remove.isPending}
                  className="text-muted-foreground hover:text-destructive flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
