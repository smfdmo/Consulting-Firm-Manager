import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft, Plus, Calendar, DollarSign, Users, UserPlus, X,
  CalendarClock, FolderKanban, ListTodo, MessageSquare, Trash2, Clock, Upload, Loader2, Target, Shield, FolderOpen,
} from "lucide-react";
import { getStatusColor, formatCurrency, formatDate, getPriorityColor, getEntityBadge } from "@/lib/formatters";
import { Link, useRoute } from "wouter";
import type { Project, Client, Task, Associate, ProjectAssignment, ProjectUpdate } from "@shared/schema";

function parseTasksFromFile(content: string, filename: string): string[] {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "csv") {
    const lines = content.split(/\r?\n/).filter(l => l.trim());
    if (lines.length === 0) return [];
    const header = lines[0].toLowerCase();
    const hasHeader = header.includes("task") || header.includes("title") || header.includes("name") || header.includes("description");
    const dataLines = hasHeader ? lines.slice(1) : lines;
    return dataLines.map(line => {
      const parts = line.split(",").map(p => p.trim().replace(/^["']|["']$/g, ""));
      return parts[0];
    }).filter(t => t.length > 0);
  }
  if (ext === "json") {
    try {
      const parsed = JSON.parse(content);
      const arr = Array.isArray(parsed) ? parsed : parsed.tasks || parsed.items || [];
      return arr.map((item: any) => typeof item === "string" ? item : item.title || item.name || item.task || "").filter((t: string) => t.length > 0);
    } catch { return []; }
  }
  return content.split(/\r?\n/).map(l => l.replace(/^[-*•●◦▪▸▹►\d.)\]]+\s*/, "").trim()).filter(l => l.length > 0);
}

const taskFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional().default(""),
  priority: z.string().default("medium"),
  assignedEntity: z.string().default("SPS"),
  dueDate: z.string().optional().default(""),
});

function InlineTaskForm({ projectId, onSuccess }: { projectId: number; onSuccess: () => void }) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof taskFormSchema>>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: { title: "", description: "", priority: "medium", assignedEntity: "SPS", dueDate: "" },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      form.reset();
      onSuccess();
      toast({ title: "Task created" });
    },
  });

  function onSubmit(values: z.infer<typeof taskFormSchema>) {
    createMutation.mutate({ ...values, projectId, dueDate: values.dueDate || null });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} placeholder="What needs to be done?" data-testid="input-detail-task-title" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} placeholder="Details..." data-testid="input-detail-task-description" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-3 gap-3">
          <FormField control={form.control} name="priority" render={({ field }) => (
            <FormItem>
              <FormLabel>Priority</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger data-testid="select-detail-task-priority"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="assignedEntity" render={({ field }) => (
            <FormItem>
              <FormLabel>Entity</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="SPS">SPS</SelectItem>
                  <SelectItem value="MJPSA">MJPSA</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="dueDate" render={({ field }) => (
            <FormItem><FormLabel>Due Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-detail-task-due" /></FormControl></FormItem>
          )} />
        </div>
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={createMutation.isPending} data-testid="button-detail-save-task">
            <Plus className="w-3.5 h-3.5 mr-1" />Add Task
          </Button>
        </div>
      </form>
    </Form>
  );
}

function ProjectAssignmentsSection({ projectId }: { projectId: number }) {
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedAssociateId, setSelectedAssociateId] = useState("");
  const [assignRate, setAssignRate] = useState("");
  const { toast } = useToast();

  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/projects", projectId, "assignments"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/assignments`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: allAssociates = [] } = useQuery<Associate[]>({ queryKey: ["/api/associates"] });

  const assignedIds = new Set(assignments.map(a => a.associateId));
  const available = allAssociates.filter(a => !assignedIds.has(a.id) && a.status === "active");
  const associateMap = Object.fromEntries(allAssociates.map(a => [a.id, a]));

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/assignments`, {
      associateId: parseInt(selectedAssociateId),
      hourlyRate: assignRate || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "assignments"] });
      setAssignOpen(false);
      setSelectedAssociateId("");
      setAssignRate("");
      toast({ title: "Associate assigned" });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/project-assignments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "assignments"] });
      toast({ title: "Associate removed" });
    },
  });

  return (
    <Card data-testid="card-detail-assignments">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4" />
            Team
            <Badge variant="secondary" className="ml-1">{assignments.length}</Badge>
          </CardTitle>
          <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-detail-assign">
                <UserPlus className="w-3.5 h-3.5 mr-1" />Assign
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Assign Associate</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Select value={selectedAssociateId} onValueChange={setSelectedAssociateId}>
                  <SelectTrigger data-testid="select-detail-assign-associate"><SelectValue placeholder="Select associate" /></SelectTrigger>
                  <SelectContent>
                    {available.map(a => <SelectItem key={a.id} value={String(a.id)}>{a.name} ({a.role})</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="number" step="0.01" placeholder="Hourly rate (optional)" value={assignRate} onChange={e => setAssignRate(e.target.value)} data-testid="input-detail-assign-rate" />
                <Button className="w-full" disabled={!selectedAssociateId || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-detail-confirm-assign">Assign</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {assignments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-3">No team members assigned yet</p>
        ) : (
          <div className="space-y-2">
            {assignments.map(a => {
              const assoc = associateMap[a.associateId];
              return (
                <div key={a.id} className="flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-muted/50" data-testid={`detail-assignment-${a.id}`}>
                  <div>
                    <p className="text-sm font-medium">{assoc?.name || `#${a.associateId}`}</p>
                    <p className="text-xs text-muted-foreground">{assoc?.role} · {assoc?.entity}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.hourlyRate && <span className="text-xs text-muted-foreground">${a.hourlyRate}/hr</span>}
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => removeMutation.mutate(a.id)}>
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const projectId = Number(params?.id);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [updateText, setUpdateText] = useState("");
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!projectId,
  });

  const { data: clients = [] } = useQuery<Client[]>({ queryKey: ["/api/clients"] });
  const clientMap = Object.fromEntries(clients.map(c => [c.id, c.name]));

  const { data: projectTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?projectId=${projectId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!projectId,
  });

  const { data: updates = [] } = useQuery<ProjectUpdate[]>({
    queryKey: ["/api/projects", projectId, "updates"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/updates`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!projectId,
  });

  const taskUpdateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/tasks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
    },
  });

  const taskDeleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task deleted" });
    },
  });

  const addUpdateMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/updates`, { content: updateText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "updates"] });
      setUpdateText("");
      toast({ title: "Update posted" });
    },
  });

  const deleteUpdateMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/project-updates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "updates"] });
      toast({ title: "Update deleted" });
    },
  });

  if (projectLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6">
        <Link href="/projects" className="text-sm text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />Back to Projects
        </Link>
        <p className="mt-4 text-muted-foreground">Project not found.</p>
      </div>
    );
  }

  const todoTasks = projectTasks.filter(t => t.status !== "done");
  const doneTasks = projectTasks.filter(t => t.status === "done");

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href="/projects" className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-projects">
          <ArrowLeft className="w-4 h-4" />Back to Projects
        </Link>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-project-detail-name">{project.name}</h1>
          {project.projectNumber && <Badge variant="secondary" className="text-xs font-mono" data-testid="text-project-number">{project.projectNumber}</Badge>}
          <Badge variant="secondary" className={getStatusColor(project.status || "pipeline")}>{project.status}</Badge>
          <Badge variant="outline" className="text-xs">{project.contractType}</Badge>
          {project.projectType && project.projectType !== "other" && (
            <Badge variant="outline" className="text-xs bg-primary/5" data-testid="text-project-type">
              {project.projectType === "strategic_plan" ? "Strategic Plan" :
               project.projectType === "standards_of_cover" ? "Standards of Cover" :
               project.projectType === "community_risk_assessment" ? "Community Risk Assessment" :
               project.projectType === "fire_department_assessment" ? "Fire Department Assessment" :
               project.projectType}
            </Badge>
          )}
          <Link href={`/strategic-plan/${projectId}`}>
            <Button variant="outline" size="sm" data-testid="button-strategic-plan">
              <Target className="w-3.5 h-3.5 mr-1" />Strategic Plan
            </Button>
          </Link>
          <Link href={`/soc-report/${projectId}`}>
            <Button variant="outline" size="sm" data-testid="button-soc-report">
              <Shield className="w-3.5 h-3.5 mr-1" />Standards of Cover
            </Button>
          </Link>
          <Link href={`/projects/${projectId}/timeline`}>
            <Button variant="outline" size="sm" data-testid="button-timeline">
              <CalendarClock className="w-3.5 h-3.5 mr-1" />Timeline
            </Button>
          </Link>
          <Link href={`/projects/${projectId}/data-collection`}>
            <Button variant="outline" size="sm" data-testid="button-data-collection">
              <FolderOpen className="w-3.5 h-3.5 mr-1" />Data Collection
            </Button>
          </Link>
        </div>
        <p className="text-sm text-muted-foreground mt-1" data-testid="text-project-detail-client">
          {clientMap[project.clientId] || "Unknown Client"}
        </p>
        {project.description && <p className="text-sm text-muted-foreground mt-2">{project.description}</p>}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2 flex-wrap">
          {project.budgetAmount && (
            <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.budgetAmount)} budget</span>
          )}
          {project.monthlyBillingAmount && (
            <span className="flex items-center gap-1"><CalendarClock className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo</span>
          )}
          {project.hourlyRate && (
            <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${project.hourlyRate}/hr</span>
          )}
          {project.startDate && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />{formatDate(project.startDate)} - {project.endDate ? formatDate(project.endDate) : "Ongoing"}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card data-testid="card-detail-tasks">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <ListTodo className="w-4 h-4" />
                  Tasks
                  <Badge variant="secondary" className="ml-1">{todoTasks.length} open</Badge>
                </CardTitle>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept=".txt,.csv,.json,.md"
                    className="hidden"
                    id="upload-tasks-detail"
                    data-testid="input-upload-tasks-detail"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploading(true);
                      try {
                        const content = await file.text();
                        const parsed = parseTasksFromFile(content, file.name);
                        if (parsed.length === 0) {
                          toast({ title: "No tasks found", description: "Could not find any tasks in the uploaded file.", variant: "destructive" });
                          setUploading(false);
                          e.target.value = "";
                          return;
                        }
                        const res = await apiRequest("POST", "/api/tasks/bulk", { projectId, tasks: parsed });
                        const result = await res.json();
                        queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
                        queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
                        queryClient.invalidateQueries({ queryKey: ["/api/today"] });
                        toast({ title: `${result.count} tasks imported`, description: `From ${file.name}` });
                      } catch {
                        toast({ title: "Upload failed", variant: "destructive" });
                      }
                      setUploading(false);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => document.getElementById("upload-tasks-detail")?.click()}
                    data-testid="button-upload-tasks-detail"
                  >
                    {uploading ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1" />}
                    Upload Tasks
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setTaskFormOpen(!taskFormOpen)} data-testid="button-toggle-task-form">
                    <Plus className="w-3.5 h-3.5 mr-1" />{taskFormOpen ? "Cancel" : "Add Task"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {taskFormOpen && (
                <div className="border rounded-md p-3 bg-muted/30">
                  <InlineTaskForm projectId={projectId} onSuccess={() => setTaskFormOpen(false)} />
                </div>
              )}

              {todoTasks.length === 0 && !taskFormOpen ? (
                <p className="text-sm text-muted-foreground text-center py-4">No open tasks. Click "Add Task" to create one.</p>
              ) : (
                <div className="space-y-1">
                  {todoTasks.map(task => (
                    <div key={task.id} className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-muted/50 transition-colors" data-testid={`detail-task-${task.id}`}>
                      <Checkbox
                        checked={false}
                        onCheckedChange={() => taskUpdateMutation.mutate({ id: task.id, data: { status: "done" } })}
                        data-testid={`checkbox-detail-task-${task.id}`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{task.title}</p>
                        {task.description && <p className="text-xs text-muted-foreground line-clamp-1">{task.description}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant="secondary" className={`text-xs ${getPriorityColor(task.priority || "medium")}`}>{task.priority}</Badge>
                        <Badge variant="secondary" className={`text-xs ${getEntityBadge(task.assignedEntity || "SPS")}`}>{task.assignedEntity}</Badge>
                        {task.dueDate && <span className="text-xs text-muted-foreground flex items-center gap-0.5"><Calendar className="w-3 h-3" />{formatDate(task.dueDate)}</span>}
                        <Select value={task.status || "todo"} onValueChange={(val) => taskUpdateMutation.mutate({ id: task.id, data: { status: val } })}>
                          <SelectTrigger className="w-28 h-7 text-xs" data-testid={`select-detail-task-status-${task.id}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="todo">To Do</SelectItem>
                            <SelectItem value="in-progress">In Progress</SelectItem>
                            <SelectItem value="done">Done</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => taskDeleteMutation.mutate(task.id)} data-testid={`button-delete-detail-task-${task.id}`}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {doneTasks.length > 0 && (
                <div className="border-t pt-3 mt-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Completed ({doneTasks.length})</p>
                  <div className="space-y-1">
                    {doneTasks.map(task => (
                      <div key={task.id} className="flex items-center gap-3 py-1.5 px-2 rounded-md opacity-60" data-testid={`detail-task-done-${task.id}`}>
                        <Checkbox
                          checked={true}
                          onCheckedChange={() => taskUpdateMutation.mutate({ id: task.id, data: { status: "todo" } })}
                        />
                        <span className="text-sm line-through flex-1">{task.title}</span>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => taskDeleteMutation.mutate(task.id)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-detail-updates">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Updates
                <Badge variant="secondary" className="ml-1">{updates.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div className="flex gap-2">
                <Textarea
                  placeholder="Post an update or note..."
                  value={updateText}
                  onChange={e => setUpdateText(e.target.value)}
                  className="min-h-[60px]"
                  data-testid="input-update-text"
                />
                <Button
                  size="sm"
                  disabled={!updateText.trim() || addUpdateMutation.isPending}
                  onClick={() => addUpdateMutation.mutate()}
                  className="shrink-0 self-end"
                  data-testid="button-post-update"
                >
                  Post
                </Button>
              </div>

              {updates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-3">No updates yet</p>
              ) : (
                <div className="space-y-3">
                  {updates.map(u => (
                    <div key={u.id} className="border rounded-md p-3" data-testid={`update-${u.id}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="text-sm whitespace-pre-wrap">{u.content}</p>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            {u.createdAt ? new Date(u.createdAt).toLocaleString() : ""}
                            {u.author && <span>· {u.author}</span>}
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0" onClick={() => deleteUpdateMutation.mutate(u.id)} data-testid={`button-delete-update-${u.id}`}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <ProjectAssignmentsSection projectId={projectId} />

          {project.tags && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Tags</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.split(",").map(tag => (
                    <Badge key={tag} variant="secondary" className="text-xs">{tag.trim()}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
