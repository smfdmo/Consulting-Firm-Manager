import { useState, createContext, useContext } from "react";
import { Switch, Route, useRoute } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Today from "@/pages/today";
import Clients from "@/pages/clients";
import Projects from "@/pages/projects";
import Tasks from "@/pages/tasks";
import TimeTracking from "@/pages/time-tracking";
import Expenses from "@/pages/expenses";
import Invoices from "@/pages/invoices";
import Payments from "@/pages/payments";
import Associates from "@/pages/associates";
import AssociateInvoicesPage from "@/pages/associate-invoices";
import ClientPortal, { ClientPortalPreview } from "@/pages/client-portal";
import ProjectDetail from "@/pages/project-detail";
import ClientDetail from "@/pages/client-detail";
import Login from "@/pages/login";
import AssociatePortal from "@/pages/associate-portal";
import StrategicPlanPage from "@/pages/strategic-plan";
import SocReportPage from "@/pages/soc-report";
import StrategicPlansList from "@/pages/strategic-plans-list";
import SocReportsList from "@/pages/soc-reports-list";
import ProjectDataCollection from "@/pages/project-data-collection";
import StrategicPlanTimeline from "@/pages/strategic-plan-timeline";
import { Skeleton } from "@/components/ui/skeleton";

type ViewAsContextType = {
  viewAsAssociateId: number | null;
  setViewAsAssociateId: (id: number | null) => void;
  viewAsClientId: number | null;
  setViewAsClientId: (id: number | null) => void;
};

export const ViewAsContext = createContext<ViewAsContextType>({
  viewAsAssociateId: null,
  setViewAsAssociateId: () => {},
  viewAsClientId: null,
  setViewAsClientId: () => {},
});

export function useViewAs() {
  return useContext(ViewAsContext);
}

function AdminRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/today" component={Today} />
      <Route path="/clients/:id" component={ClientDetail} />
      <Route path="/clients" component={Clients} />
      <Route path="/associates" component={Associates} />
      <Route path="/strategic-plans" component={StrategicPlansList} />
      <Route path="/strategic-plan/:projectId" component={StrategicPlanPage} />
      <Route path="/soc-reports" component={SocReportsList} />
      <Route path="/soc-report/:projectId" component={SocReportPage} />
      <Route path="/projects/:projectId/data-collection" component={ProjectDataCollection} />
      <Route path="/projects/:projectId/timeline" component={StrategicPlanTimeline} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/projects" component={Projects} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/time" component={TimeTracking} />
      <Route path="/expenses" component={Expenses} />
      <Route path="/invoices" component={Invoices} />
      <Route path="/associate-invoices" component={AssociateInvoicesPage} />
      <Route path="/payments" component={Payments} />
      <Route component={NotFound} />
    </Switch>
  );
}

const sidebarStyle = {
  "--sidebar-width": "16rem",
  "--sidebar-width-icon": "3rem",
};

function AdminLayout() {
  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between p-2 border-b shrink-0">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <NotificationBell />
          </header>
          <main className="flex-1 overflow-hidden">
            <AdminRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AuthenticatedApp({ user }: { user: any }) {
  const [viewAsAssociateId, setViewAsAssociateId] = useState<number | null>(null);
  const [viewAsClientId, setViewAsClientId] = useState<number | null>(null);

  function handleSetViewAsAssociate(id: number | null) {
    if (id !== null) {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    } else {
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
    }
    setViewAsAssociateId(id);
  }

  function handleSetViewAsClient(id: number | null) {
    if (id !== null) {
      queryClient.invalidateQueries({ queryKey: ["/api/portal/preview", id] });
    }
    setViewAsClientId(id);
  }

  const contextValue = {
    viewAsAssociateId,
    setViewAsAssociateId: handleSetViewAsAssociate,
    viewAsClientId,
    setViewAsClientId: handleSetViewAsClient,
  };

  if (user.role === "associate") {
    return <AssociatePortal user={user} />;
  }

  if (viewAsClientId !== null) {
    return (
      <ViewAsContext.Provider value={contextValue}>
        <ClientPortalPreview clientId={viewAsClientId} onExit={() => handleSetViewAsClient(null)} />
      </ViewAsContext.Provider>
    );
  }

  if (viewAsAssociateId !== null) {
    const fakeUser = { ...user, associateId: viewAsAssociateId, role: "associate" };
    return (
      <ViewAsContext.Provider value={contextValue}>
        <AssociatePortal user={fakeUser} onExitViewAs={() => handleSetViewAsAssociate(null)} />
      </ViewAsContext.Provider>
    );
  }

  return (
    <ViewAsContext.Provider value={contextValue}>
      <AdminLayout />
    </ViewAsContext.Provider>
  );
}

function AppContent() {
  const [isPortal] = useRoute("/portal/:token");

  const { data: user, isLoading, error } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  if (isPortal) {
    return <ClientPortal />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Skeleton className="h-8 w-32" />
      </div>
    );
  }

  if (error || !user) {
    return <Login onLogin={() => queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] })} />;
  }

  return <AuthenticatedApp user={user} />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
