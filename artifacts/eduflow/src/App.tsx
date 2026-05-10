import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import UploadTextbook from "@/pages/UploadTextbook";
import LessonsLibrary from "@/pages/LessonsLibrary";
import GenerateLesson from "@/pages/GenerateLesson";
import LessonDetail from "@/pages/LessonDetail";
import QuestionsLibrary from "@/pages/QuestionsLibrary";
import GenerateQuestions from "@/pages/GenerateQuestions";
import QuestionSetDetail from "@/pages/QuestionSetDetail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/upload" component={UploadTextbook} />
        <Route path="/lessons" component={LessonsLibrary} />
        <Route path="/lessons/generate" component={GenerateLesson} />
        <Route path="/lessons/:id" component={LessonDetail} />
        <Route path="/questions" component={QuestionsLibrary} />
        <Route path="/questions/generate" component={GenerateQuestions} />
        <Route path="/questions/:id" component={QuestionSetDetail} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
