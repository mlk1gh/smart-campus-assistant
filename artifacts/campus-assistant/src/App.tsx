import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";

// Pages
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Chat from "@/pages/chat";
import Events from "@/pages/events";
import Departments from "@/pages/departments";
import Faqs from "@/pages/faqs";
import AcademicCalendar from "@/pages/calendar";
import Locations from "@/pages/locations";
import Feedback from "@/pages/feedback";
import MySchedule from "@/pages/my-schedule";
import Tasks from "@/pages/tasks";
import GPACalculator from "@/pages/gpa-calculator";
import Clubs from "@/pages/clubs";
import Faculty from "@/pages/faculty";
import Notes from "@/pages/notes";
import Assignments from "@/pages/assignments";
import Quizzes from "@/pages/quizzes";
import Announcements from "@/pages/announcements";
import Library from "@/pages/library";
import Support from "@/pages/support";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRouter() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/register" />;
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/chat" component={Chat} />
        <Route path="/events" component={Events} />
        <Route path="/departments" component={Departments} />
        <Route path="/faqs" component={Faqs} />
        <Route path="/calendar" component={AcademicCalendar} />
        <Route path="/locations" component={Locations} />
        <Route path="/feedback" component={Feedback} />
        <Route path="/my-schedule" component={MySchedule} />
        <Route path="/tasks" component={Tasks} />
        <Route path="/gpa-calculator" component={GPACalculator} />
        <Route path="/clubs" component={Clubs} />
        <Route path="/faculty" component={Faculty} />
        <Route path="/notes" component={Notes} />
        <Route path="/assignments" component={Assignments} />
        <Route path="/quizzes" component={Quizzes} />
        <Route path="/announcements" component={Announcements} />
        <Route path="/library" component={Library} />
        <Route path="/support" component={Support} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;

  return (
    <Switch>
      <Route path="/register">
        {isAuthenticated ? <Redirect to="/" /> : <Register />}
      </Route>
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/" /> : <Login />}
      </Route>
      <Route>
        <ProtectedRouter />
      </Route>
    </Switch>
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
