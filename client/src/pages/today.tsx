import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarCheck, AlertTriangle, Clock, Users, FileCheck,
  ChevronRight, Flame, AlertCircle, Info, CalendarClock
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === "high") return <Flame className="w-4 h-4 text-red-500" />;
  if (severity === "medium") return <AlertCircle className="w-4 h-4 text-amber-500" />;
  return <Info className="w-4 h-4 text-blue-500" />;
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    high: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    low: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  };
  return <Badge variant="secondary" className={`text-xs ${colors[priority] || ""}`}>{priority}</Badge>;
}

function TaskRow({ task }: { task: any }) {
  return (
    <div className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors" data-testid={`task-row-${task.id}`}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{task.title}</p>
        <p className="text-xs text-muted-foreground">{task.projectName} · {task.clientName}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <PriorityBadge priority={task.priority || "medium"} />
        {task.dueDate && <span className="text-xs text-muted-foreground">{formatDate(task.dueDate)}</span>}
      </div>
    </div>
  );
}

export default function Today() {
  const { data, isLoading } = useQuery<any>({
    queryKey: ["/api/today"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    );
  }

  const {
    tasksDueToday = [],
    tasksOverdue = [],
    tasksUpcoming = [],
    pendingApprovals = [],
    staffingGaps = [],
    overdueInvoices = [],
    projectsEndingSoon = [],
    hoursToday = 0,
    alerts = [],
  } = data || {};

  const pendingTotal = pendingApprovals.reduce((s: number, i: any) => s + parseFloat(i.amount || "0"), 0);
  const overdueInvoiceTotal = overdueInvoices.reduce((s: number, i: any) => s + parseFloat(i.total || "0"), 0);

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-today-title">Today</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card data-testid="card-tasks-due">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900/30">
              <CalendarCheck className="w-5 h-5 text-blue-700 dark:text-blue-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tasks Due Today</p>
              <p className="text-lg font-semibold" data-testid="text-tasks-due-count">{tasksDueToday.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card data-testid="card-overdue-tasks">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="w-5 h-5 text-red-700 dark:text-red-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Overdue Tasks</p>
              <p className="text-lg font-semibold" data-testid="text-overdue-count">{tasksOverdue.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card data-testid="card-approvals">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-amber-100 dark:bg-amber-900/30">
              <FileCheck className="w-5 h-5 text-amber-700 dark:text-amber-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Approvals Waiting</p>
              <p className="text-lg font-semibold" data-testid="text-approvals-count">{pendingApprovals.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card data-testid="card-hours-today">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-violet-100 dark:bg-violet-900/30">
              <Clock className="w-5 h-5 text-violet-700 dark:text-violet-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Hours Logged Today</p>
              <p className="text-lg font-semibold" data-testid="text-hours-today">{hoursToday}h</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {alerts.length > 0 && (
        <Card data-testid="card-alerts">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {alerts.map((alert: any, i: number) => (
              <div key={i} className="flex items-center gap-3 py-2 px-3 rounded-md bg-muted/50" data-testid={`alert-${alert.type}`}>
                <SeverityIcon severity={alert.severity} />
                <span className="text-sm flex-1">{alert.message}</span>
                <Badge variant="outline" className="text-xs capitalize">{alert.severity}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="card-tasks-today-list">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarCheck className="w-4 h-4" />
              Tasks Due Today
              {tasksDueToday.length > 0 && <Badge variant="secondary" className="ml-auto">{tasksDueToday.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {tasksDueToday.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No tasks due today</p>
            ) : (
              <div className="space-y-1">
                {tasksDueToday.map((t: any) => <TaskRow key={t.id} task={t} />)}
              </div>
            )}

            {tasksOverdue.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-2 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Overdue
                </p>
                <div className="space-y-1">
                  {tasksOverdue.map((t: any) => <TaskRow key={t.id} task={t} />)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-upcoming-tasks">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="w-4 h-4" />
              Upcoming (7 days)
              {tasksUpcoming.length > 0 && <Badge variant="secondary" className="ml-auto">{tasksUpcoming.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {tasksUpcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No upcoming tasks this week</p>
            ) : (
              <div className="space-y-1">
                {tasksUpcoming.map((t: any) => <TaskRow key={t.id} task={t} />)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-pending-approvals">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCheck className="w-4 h-4" />
              Approvals Waiting
              {pendingApprovals.length > 0 && (
                <Badge variant="secondary" className="ml-auto">{formatCurrency(String(pendingTotal))}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {pendingApprovals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No pending approvals</p>
            ) : (
              <div className="space-y-1">
                {pendingApprovals.map((inv: any) => (
                  <div key={inv.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors" data-testid={`approval-${inv.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{inv.invoiceNumber || "No #"}</p>
                      <p className="text-xs text-muted-foreground">{inv.description || "Associate invoice"} · {formatDate(inv.date)}</p>
                    </div>
                    <span className="text-sm font-medium">{formatCurrency(inv.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-staffing-gaps">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Staffing Gaps
              {staffingGaps.length > 0 && <Badge variant="destructive" className="ml-auto">{staffingGaps.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {staffingGaps.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">All active projects are staffed</p>
            ) : (
              <div className="space-y-1">
                {staffingGaps.map((p: any) => (
                  <div key={p.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors" data-testid={`staffing-gap-${p.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.clientName}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">No associates</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {(overdueInvoices.length > 0 || projectsEndingSoon.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {overdueInvoices.length > 0 && (
            <Card data-testid="card-overdue-invoices">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  Overdue Invoices
                  <Badge variant="destructive" className="ml-auto">{formatCurrency(String(overdueInvoiceTotal))}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-1">
                {overdueInvoices.map((inv: any) => (
                  <div key={inv.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors" data-testid={`overdue-invoice-${inv.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{inv.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">Due {formatDate(inv.dueDate)}</p>
                    </div>
                    <span className="text-sm font-medium text-red-600 dark:text-red-400">{formatCurrency(inv.total)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {projectsEndingSoon.length > 0 && (
            <Card data-testid="card-projects-ending">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <CalendarClock className="w-4 h-4" />
                  Projects Ending Soon
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-1">
                {projectsEndingSoon.map((p: any) => (
                  <div key={p.id} className="flex items-center gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors" data-testid={`ending-project-${p.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.clientName}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">Ends {formatDate(p.endDate)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
