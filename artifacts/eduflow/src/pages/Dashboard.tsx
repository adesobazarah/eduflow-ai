import { Link } from "wouter";
import { useGetDashboardStats, getGetDashboardStatsQueryKey, useGetRecentActivity, getGetRecentActivityQueryKey } from "@workspace/api-client-react";
import { BookOpen, FileText, HelpCircle, Upload, Plus, Clock, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number | undefined; icon: React.ComponentType<{ className?: string }>; color: string;
}) {
  return (
    <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="pt-6 pb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium">{label}</p>
            {value === undefined ? (
              <Skeleton className="h-8 w-12 mt-1" />
            ) : (
              <p className="text-3xl font-bold text-foreground mt-1" data-testid={`stat-${label.toLowerCase().replace(/\s/g, "-")}`}>{value}</p>
            )}
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const stats = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const recent = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() } });

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome to EduFlow AI — your NERDC-aligned teaching assistant.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/lessons/generate">
            <Button data-testid="button-generate-lesson" className="gap-2">
              <Plus className="w-4 h-4" />
              New Lesson
            </Button>
          </Link>
          <Link href="/questions/generate">
            <Button variant="secondary" data-testid="button-generate-questions" className="gap-2">
              <Plus className="w-4 h-4" />
              New Questions
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Textbooks"
          value={stats.data?.totalTextbooks}
          icon={BookOpen}
          color="bg-primary/10 text-primary"
        />
        <StatCard
          label="Lesson Notes"
          value={stats.data?.totalLessons}
          icon={FileText}
          color="bg-secondary/20 text-secondary"
        />
        <StatCard
          label="Question Sets"
          value={stats.data?.totalQuestionSets}
          icon={HelpCircle}
          color="bg-accent text-accent-foreground"
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-base font-semibold text-foreground mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link href="/upload">
            <div data-testid="quick-action-upload" className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 cursor-pointer transition-colors group">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <Upload className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Upload Textbook</p>
                <p className="text-xs text-muted-foreground">Add NERDC textbook content</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
          <Link href="/lessons/generate">
            <div data-testid="quick-action-lesson" className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 cursor-pointer transition-colors group">
              <div className="w-10 h-10 rounded-xl bg-secondary/20 flex items-center justify-center group-hover:bg-secondary/30 transition-colors">
                <FileText className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Generate Lesson Note</p>
                <p className="text-xs text-muted-foreground">5-step NERDC format</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
          <Link href="/questions/generate">
            <div data-testid="quick-action-questions" className="flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:bg-muted/50 cursor-pointer transition-colors group">
              <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center group-hover:opacity-80 transition-colors">
                <HelpCircle className="w-5 h-5 text-accent-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Generate Questions</p>
                <p className="text-xs text-muted-foreground">MCQ & essay questions</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Lessons */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-secondary" />
                Recent Lesson Notes
              </CardTitle>
              <Link href="/lessons">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recent.isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : !recent.data?.recentLessons?.length ? (
              <div className="text-center py-8">
                <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No lesson notes yet.</p>
                <Link href="/lessons/generate">
                  <span className="text-xs text-primary hover:underline cursor-pointer mt-1 inline-block">Generate your first lesson</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.data.recentLessons.map((lesson) => (
                  <Link key={lesson.id} href={`/lessons/${lesson.id}`}>
                    <div data-testid={`recent-lesson-${lesson.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 cursor-pointer transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-secondary/20 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4 text-secondary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{lesson.topic}</p>
                        <p className="text-xs text-muted-foreground">{lesson.subject} · {lesson.classLevel}</p>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(lesson.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Questions */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-accent-foreground" />
                Recent Question Sets
              </CardTitle>
              <Link href="/questions">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recent.isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : !recent.data?.recentQuestionSets?.length ? (
              <div className="text-center py-8">
                <HelpCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No question sets yet.</p>
                <Link href="/questions/generate">
                  <span className="text-xs text-primary hover:underline cursor-pointer mt-1 inline-block">Generate your first question set</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.data.recentQuestionSets.map((qs) => (
                  <Link key={qs.id} href={`/questions/${qs.id}`}>
                    <div data-testid={`recent-qs-${qs.id}`} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 cursor-pointer transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
                        <HelpCircle className="w-4 h-4 text-accent-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{qs.topic}</p>
                        <p className="text-xs text-muted-foreground">{qs.subject} · {qs.classLevel} · <Badge variant="outline" className="text-xs py-0 px-1">{qs.difficulty}</Badge></p>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(qs.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Subject Breakdown */}
      {stats.data?.subjectBreakdown && stats.data.subjectBreakdown.length > 0 && (
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Content by Subject</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {stats.data.subjectBreakdown.map((item) => (
                <div key={item.subject} data-testid={`subject-${item.subject}`} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                  <p className="text-sm font-medium text-foreground truncate mr-2">{item.subject}</p>
                  <div className="flex gap-2 flex-shrink-0">
                    <Badge variant="secondary" className="text-xs">{item.lessonCount} L</Badge>
                    <Badge variant="outline" className="text-xs">{item.questionSetCount} Q</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
