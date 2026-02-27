import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FolderKanban,
  Clock,
  DollarSign,
  FileText,
  AlertTriangle,
  TrendingUp,
  Users,
  Calendar,
  CalendarClock,
} from "lucide-react";
import { formatCurrency, formatHours, formatDate, getStatusColor } from "@/lib/formatters";
import type { Task } from "@shared/schema";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your consulting operations
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-active-projects">{stats?.activeProjectCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.totalProjects || 0} total projects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unbilled Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-unbilled-hours">{formatHours(stats?.unbilledHours)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(stats?.unbilledAmount)} unbilled
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Invoices</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-open-invoices">{stats?.openInvoiceCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(stats?.openInvoiceTotal)} outstanding
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-revenue">{formatCurrency(stats?.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              SPS external invoices (paid)
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Hours This Period
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">This Week</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">SPS</span>
                      <span className="text-sm text-muted-foreground" data-testid="text-sps-week-hours">
                        {formatHours(stats?.hoursThisWeek?.SPS)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all"
                        style={{ width: `${Math.min(100, ((stats?.hoursThisWeek?.SPS || 0) / 40) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">MJPSA</span>
                      <span className="text-sm text-muted-foreground" data-testid="text-mjpsa-week-hours">
                        {formatHours(stats?.hoursThisWeek?.MJPSA)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${Math.min(100, ((stats?.hoursThisWeek?.MJPSA || 0) / 40) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">This Month</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">SPS</span>
                      <span className="text-sm text-muted-foreground" data-testid="text-sps-month-hours">
                        {formatHours(stats?.hoursThisMonth?.SPS)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all"
                        style={{ width: `${Math.min(100, ((stats?.hoursThisMonth?.SPS || 0) / 160) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">MJPSA</span>
                      <span className="text-sm text-muted-foreground" data-testid="text-mjpsa-month-hours">
                        {formatHours(stats?.hoursThisMonth?.MJPSA)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${Math.min(100, ((stats?.hoursThisMonth?.MJPSA || 0) / 160) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Upcoming Deadlines
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats?.upcomingDeadlines?.length > 0 ? (
              <div className="space-y-3">
                {stats.upcomingDeadlines.map((task: Task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2"
                    data-testid={`task-deadline-${task.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                    <Badge variant="secondary" className={getStatusColor(task.priority || "medium")}>
                      {task.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Calendar className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">No upcoming deadlines</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-active-projects-list">
        <CardHeader>
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <FolderKanban className="h-4 w-4" />
            Active Projects
            {stats?.activeProjects?.length > 0 && (
              <Badge variant="secondary" className="ml-auto">{stats.activeProjects.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats?.activeProjects?.length > 0 ? (
            <div className="space-y-3">
              {stats.activeProjects.map((project: any) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors"
                  data-testid={`dashboard-project-${project.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <Link href="/projects" className="text-sm font-medium truncate hover:underline cursor-pointer" data-testid={`text-project-name-${project.id}`}>
                      {project.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{project.clientName}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="text-xs">{project.contractType}</Badge>
                    {project.monthlyBillingAmount && (
                      <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                        <CalendarClock className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo
                      </span>
                    )}
                    {project.hourlyRate && !project.monthlyBillingAmount && (
                      <span className="text-xs text-muted-foreground">${project.hourlyRate}/hr</span>
                    )}
                    {project.startDate && (
                      <span className="text-xs text-muted-foreground hidden md:inline">
                        {formatDate(project.startDate)}{project.endDate ? ` - ${formatDate(project.endDate)}` : ""}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <FolderKanban className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No active projects</p>
              <Link href="/projects" className="text-xs text-primary hover:underline mt-1">View all projects</Link>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-clients">{stats?.totalClients || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">SPS clients managed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue Invoices</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-overdue-invoices">{stats?.overdueInvoiceCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Projects</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-all-projects">{stats?.totalProjects || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Across all clients</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
