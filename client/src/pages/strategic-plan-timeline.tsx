import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft, Calendar, Check, Clock, Play, RotateCcw,
  ChevronDown, ChevronRight, Milestone, CalendarCheck, Loader2, AlertCircle,
} from "lucide-react";
import type { Project, ProjectMilestone } from "@shared/schema";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Check }> = {
  not_started: { label: "Not Started", color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", icon: Clock },
  in_progress: { label: "In Progress", color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300", icon: Play },
  complete: { label: "Complete", color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300", icon: Check },
};

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const due = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getDueBadge(dateStr: string | null | undefined, status: string) {
  if (status === "complete") return null;
  const days = daysUntil(dateStr);
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive" className="text-xs" data-testid="badge-overdue">Overdue by {Math.abs(days)}d</Badge>;
  if (days <= 3) return <Badge variant="destructive" className="text-xs opacity-80" data-testid="badge-due-soon">Due in {days}d</Badge>;
  if (days <= 7) return <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300" data-testid="badge-upcoming">Due in {days}d</Badge>;
  return null;
}

type PhaseGroup = {
  phase: string;
  milestones: ProjectMilestone[];
};

function groupByPhase(milestones: ProjectMilestone[]): PhaseGroup[] {
  const map = new Map<string, ProjectMilestone[]>();
  for (const m of milestones) {
    if (!map.has(m.phase)) map.set(m.phase, []);
    map.get(m.phase)!.push(m);
  }
  return Array.from(map.entries()).map(([phase, milestones]) => ({ phase, milestones }));
}

function getPhaseProgress(milestones: ProjectMilestone[]) {
  const total = milestones.length;
  const complete = milestones.filter(m => m.status === "complete").length;
  return { total, complete, percent: total > 0 ? Math.round((complete / total) * 100) : 0 };
}

export default function StrategicPlanTimeline() {
  const [, params] = useRoute("/projects/:projectId/timeline");
  const projectId = Number(params?.projectId);
  const { toast } = useToast();
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set());
  const [editingDate, setEditingDate] = useState<{ id: number; dueDate: string } | null>(null);
  const [recalcDialogOpen, setRecalcDialogOpen] = useState(false);

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
  });

  const { data: milestones = [], isLoading: milestonesLoading } = useQuery<ProjectMilestone[]>({
    queryKey: ["/api/projects", projectId, "milestones"],
  });

  const { data: dataCollectionItems = [] } = useQuery<any[]>({
    queryKey: ["/api/projects", projectId, "readiness"],
    enabled: milestones.length > 0,
  });

  const initMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/initialize-milestones`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "milestones"] });
      toast({ title: "Strategic Plan milestones initialized" });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/milestones/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "milestones"] });
    },
  });

  const recalcMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/recalculate-milestones`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "milestones"] });
      setRecalcDialogOpen(false);
      toast({ title: "Milestone dates recalculated from project start date" });
    },
  });

  const togglePhase = (phase: string) => {
    setExpandedPhases(prev => {
      const next = new Set(prev);
      if (next.has(phase)) next.delete(phase);
      else next.add(phase);
      return next;
    });
  };

  const cycleStatus = (milestone: ProjectMilestone) => {
    const order = ["not_started", "in_progress", "complete"];
    const currentIdx = order.indexOf(milestone.status || "not_started");
    const nextStatus = order[(currentIdx + 1) % order.length];
    const completedDate = nextStatus === "complete" ? new Date().toISOString().split("T")[0] : null;
    updateMut.mutate({
      id: milestone.id,
      data: { status: nextStatus, completedDate },
    });
  };

  const saveDate = () => {
    if (!editingDate) return;
    updateMut.mutate({
      id: editingDate.id,
      data: { dueDate: editingDate.dueDate },
    });
    setEditingDate(null);
  };

  if (projectLoading || milestonesLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!project) return <div className="p-6">Project not found</div>;

  const phases = groupByPhase(milestones);
  const overallProgress = milestones.length > 0
    ? Math.round((milestones.filter(m => m.status === "complete").length / milestones.length) * 100)
    : 0;

  const allExpanded = phases.length > 0 && phases.every(p => expandedPhases.has(p.phase));

  const readinessData = dataCollectionItems as any;
  const dataCollectionProgress = readinessData?.totalItems > 0
    ? { approved: readinessData.approvedItems || 0, total: readinessData.totalItems || 0 }
    : null;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to Project
        </Link>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2" data-testid="text-timeline-title">
              <Milestone className="w-6 h-6 text-primary" />
              Strategic Plan Timeline
            </h1>
            <p className="text-sm text-muted-foreground mt-1" data-testid="text-project-name">{project.name}</p>
          </div>
          {milestones.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (allExpanded) setExpandedPhases(new Set());
                  else setExpandedPhases(new Set(phases.map(p => p.phase)));
                }}
                data-testid="button-toggle-all"
              >
                {allExpanded ? "Collapse All" : "Expand All"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRecalcDialogOpen(true)}
                data-testid="button-recalculate"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" />Recalculate Dates
              </Button>
            </div>
          )}
        </div>
      </div>

      {milestones.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Milestone className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No milestones yet</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-6">
              Initialize the default Strategic Plan milestones to create a phased timeline with 13 key milestones across 5 phases.
              {project.startDate
                ? ` Dates will be calculated from the project start date (${formatDate(project.startDate)}).`
                : " Dates will be calculated from today since no project start date is set."}
            </p>
            <Button onClick={() => initMut.mutate()} disabled={initMut.isPending} size="lg" data-testid="button-initialize-milestones">
              {initMut.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <CalendarCheck className="w-5 h-5 mr-2" />}
              Initialize Strategic Plan Milestones
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Overall Progress</div>
                    <div className="text-2xl font-bold" data-testid="text-overall-progress">{overallProgress}%</div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {milestones.filter(m => m.status === "complete").length} of {milestones.length} milestones complete
                  </div>
                </div>
                {project.startDate && (
                  <div className="text-sm text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5 inline mr-1" />
                    Anchor: {formatDate(project.startDate)}
                  </div>
                )}
              </div>
              <div className="w-full bg-muted rounded-full h-3" data-testid="progress-bar-overall">
                <div
                  className="bg-primary h-3 rounded-full transition-all duration-500"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {dataCollectionProgress && (
            <Card className="border-dashed">
              <CardContent className="py-4 flex items-center gap-3">
                <AlertCircle className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">
                  <strong>Data Collection:</strong>{" "}
                  {dataCollectionProgress.approved} of {dataCollectionProgress.total} items approved
                  {dataCollectionProgress.approved === dataCollectionProgress.total
                    ? <Badge className="ml-2 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">Complete</Badge>
                    : <Badge className="ml-2 bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">In Progress</Badge>
                  }
                </span>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {phases.map((group) => {
              const progress = getPhaseProgress(group.milestones);
              const isExpanded = expandedPhases.has(group.phase);
              return (
                <Card key={group.phase} data-testid={`card-phase-${group.phase.replace(/\s+/g, "-").toLowerCase()}`}>
                  <CardHeader
                    className="cursor-pointer select-none py-4"
                    onClick={() => togglePhase(group.phase)}
                    data-testid={`header-phase-${group.phase.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        <CardTitle className="text-base">{group.phase}</CardTitle>
                        <Badge variant="secondary" className="text-xs">
                          {progress.complete}/{progress.total}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-500"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-8 text-right">{progress.percent}%</span>
                      </div>
                    </div>
                  </CardHeader>
                  {isExpanded && (
                    <CardContent className="pt-0 pb-4">
                      <div className="space-y-2">
                        {group.milestones.map((m) => {
                          const config = STATUS_CONFIG[m.status || "not_started"];
                          const StatusIcon = config.icon;
                          return (
                            <div
                              key={m.id}
                              className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors"
                              data-testid={`milestone-row-${m.id}`}
                            >
                              <button
                                onClick={() => cycleStatus(m)}
                                className={`flex items-center justify-center w-7 h-7 rounded-full border-2 transition-colors ${
                                  m.status === "complete"
                                    ? "bg-green-500 border-green-500 text-white"
                                    : m.status === "in_progress"
                                    ? "bg-blue-500 border-blue-500 text-white"
                                    : "border-gray-300 text-gray-400 hover:border-gray-400 dark:border-gray-600"
                                }`}
                                title={`Click to change status (${config.label})`}
                                data-testid={`button-status-${m.id}`}
                              >
                                <StatusIcon className="w-3.5 h-3.5" />
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${m.status === "complete" ? "line-through text-muted-foreground" : ""}`} data-testid={`text-milestone-title-${m.id}`}>
                                  {m.title}
                                </div>
                              </div>
                              <Badge className={`${config.color} text-xs`} data-testid={`badge-status-${m.id}`}>{config.label}</Badge>
                              {getDueBadge(m.dueDate, m.status || "not_started")}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingDate({ id: m.id, dueDate: m.dueDate || "" });
                                }}
                                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 min-w-[100px] justify-end"
                                title="Click to edit date"
                                data-testid={`button-edit-date-${m.id}`}
                              >
                                <Calendar className="w-3 h-3" />
                                {formatDate(m.dueDate)}
                              </button>
                              {m.status === "complete" && m.completedDate && (
                                <span className="text-xs text-green-600 dark:text-green-400 min-w-[80px] text-right" data-testid={`text-completed-${m.id}`}>
                                  ✓ {formatDate(m.completedDate)}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={!!editingDate} onOpenChange={(open) => !open && setEditingDate(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Due Date</DialogTitle>
          </DialogHeader>
          <Input
            type="date"
            value={editingDate?.dueDate || ""}
            onChange={(e) => setEditingDate(prev => prev ? { ...prev, dueDate: e.target.value } : null)}
            data-testid="input-edit-date"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingDate(null)} data-testid="button-cancel-date">Cancel</Button>
            <Button onClick={saveDate} data-testid="button-save-date">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={recalcDialogOpen} onOpenChange={setRecalcDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recalculate Milestone Dates</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will recalculate all milestone due dates using the original day offsets from
            the project start date{project.startDate ? ` (${formatDate(project.startDate)})` : " (today, since no start date is set)"}.
          </p>
          <p className="text-sm text-muted-foreground">
            Any manually edited dates will be overwritten. Milestone statuses will not change.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRecalcDialogOpen(false)} data-testid="button-cancel-recalc">Keep Current Dates</Button>
            <Button onClick={() => recalcMut.mutate()} disabled={recalcMut.isPending} data-testid="button-confirm-recalc">
              {recalcMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <RotateCcw className="w-4 h-4 mr-1" />}
              Recalculate Dates
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
