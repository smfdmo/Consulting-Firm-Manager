import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search, FolderKanban, Calendar, DollarSign, Users, UserPlus, X, CalendarClock, ListTodo, ChevronRight, Upload, Loader2 } from "lucide-react";
import { getStatusColor, formatCurrency, formatDate, getPriorityColor } from "@/lib/formatters";
import { useLocation } from "wouter";
import type { Project, Client, Associate, ProjectAssignment, Task } from "@shared/schema";

const PROJECT_TYPE_LABELS: Record<string, string> = {
  strategic_plan: "Strategic Plan",
  standards_of_cover: "Standards of Cover",
  community_risk_assessment: "Community Risk Assessment",
  fire_department_assessment: "Fire Department Assessment",
  other: "Other",
};

const projectFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  clientId: z.string().min(1, "Client is required"),
  projectType: z.string().default("other"),
  description: z.string().optional().default(""),
  status: z.string().default("pipeline"),
  contractType: z.string().default("hourly"),
  billingMethod: z.string().default("fixed"),
  budgetAmount: z.string().optional().default(""),
  hourlyRate: z.string().optional().default(""),
  monthlyBillingAmount: z.string().optional().default(""),
  startDate: z.string().optional().default(""),
  endDate: z.string().optional().default(""),
  tags: z.string().optional().default(""),
});

type ProjectFormValues = z.infer<typeof projectFormSchema>;

function ProjectForm({ clients, project, onSuccess }: { clients: Client[]; project?: Project | null; onSuccess: () => void }) {
  const { toast } = useToast();
  const [recalcProjectId, setRecalcProjectId] = useState<number | null>(null);
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: project?.name || "",
      clientId: project ? String(project.clientId) : "",
      projectType: project?.projectType || "other",
      description: project?.description || "",
      status: project?.status || "pipeline",
      contractType: project?.contractType || "hourly",
      billingMethod: project?.billingMethod || "fixed",
      budgetAmount: project?.budgetAmount || "",
      hourlyRate: project?.hourlyRate || "",
      monthlyBillingAmount: project?.monthlyBillingAmount || "",
      startDate: project?.startDate || "",
      endDate: project?.endDate || "",
      tags: project?.tags || "",
    },
  });

  const recalcMut = useMutation({
    mutationFn: (projectId: number) => apiRequest("POST", `/api/projects/${projectId}/recalculate-milestones`),
    onSuccess: () => {
      setRecalcProjectId(null);
      toast({ title: "Milestone dates recalculated" });
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest(project ? "PATCH" : "POST", project ? `/api/projects/${project.id}` : "/api/projects", data),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      const newStartDate = form.getValues("startDate");
      if (project && newStartDate && newStartDate !== (project.startDate || "")) {
        try {
          const res = await fetch(`/api/projects/${project.id}/milestones`, { credentials: "include" });
          const milestones = await res.json();
          if (Array.isArray(milestones) && milestones.length > 0) {
            setRecalcProjectId(project.id);
            return;
          }
        } catch {}
      }
      onSuccess();
      toast({ title: project ? "Project updated" : "Project created" });
    },
  });

  const contractType = form.watch("contractType");
  const billingMethod = form.watch("billingMethod");

  function onSubmit(values: ProjectFormValues) {
    createMutation.mutate({
      ...values,
      clientId: parseInt(values.clientId),
      budgetAmount: values.budgetAmount || null,
      hourlyRate: values.hourlyRate || null,
      monthlyBillingAmount: values.monthlyBillingAmount || null,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Project Name</FormLabel><FormControl><Input {...field} data-testid="input-project-name" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="clientId" render={({ field }) => (
          <FormItem>
            <FormLabel>Client</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-client"><SelectValue placeholder="Select client" /></SelectTrigger></FormControl>
              <SelectContent>{clients.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="projectType" render={({ field }) => (
          <FormItem>
            <FormLabel>Project Type</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-project-type"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="strategic_plan">Strategic Plan</SelectItem>
                <SelectItem value="standards_of_cover">Standards of Cover</SelectItem>
                <SelectItem value="community_risk_assessment">Community Risk Assessment</SelectItem>
                <SelectItem value="fire_department_assessment">Fire Department Assessment</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            {!project && field.value !== "other" && (
              <p className="text-xs text-muted-foreground">Tasks will be auto-generated based on the selected project type.</p>
            )}
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} data-testid="input-project-description" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="pipeline">Pipeline</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on hold">On Hold</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="contractType" render={({ field }) => (
            <FormItem>
              <FormLabel>Contract Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger data-testid="select-contract-type"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="flat">Flat Fee</SelectItem>
                  <SelectItem value="retainer">Retainer</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="nte">Not to Exceed</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="billingMethod" render={({ field }) => (
          <FormItem>
            <FormLabel>Billing Method</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-billing-method"><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="fixed">Fixed Price</SelectItem>
                <SelectItem value="time_materials">Time &amp; Materials</SelectItem>
                <SelectItem value="percentage_progress">Percentage / Progress</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              {field.value === "fixed" && "Invoice a set amount for the project or milestones."}
              {field.value === "time_materials" && "Invoice based on tracked hours and expenses."}
              {field.value === "percentage_progress" && "Invoice based on percentage of work completed."}
            </p>
          </FormItem>
        )} />
        <div className="grid grid-cols-3 gap-4">
          {(billingMethod === "fixed" || billingMethod === "percentage_progress" || contractType === "flat" || contractType === "nte") && (
            <FormField control={form.control} name="budgetAmount" render={({ field }) => (
              <FormItem><FormLabel>Contracted Amount</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-budget" /></FormControl></FormItem>
            )} />
          )}
          {(billingMethod === "time_materials" || contractType === "hourly") && (
            <FormField control={form.control} name="hourlyRate" render={({ field }) => (
              <FormItem><FormLabel>Hourly Rate</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-rate" /></FormControl></FormItem>
            )} />
          )}
          {(contractType === "monthly" || contractType === "retainer") && (
            <FormField control={form.control} name="monthlyBillingAmount" render={({ field }) => (
              <FormItem><FormLabel>Monthly Billing</FormLabel><FormControl><Input type="number" step="0.01" {...field} placeholder="$/month" data-testid="input-monthly-billing" /></FormControl></FormItem>
            )} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="startDate" render={({ field }) => (
            <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-start-date" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="endDate" render={({ field }) => (
            <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-end-date" /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="tags" render={({ field }) => (
          <FormItem><FormLabel>Tags</FormLabel><FormControl><Input {...field} placeholder="comma-separated" data-testid="input-tags" /></FormControl></FormItem>
        )} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-project">
            {project ? "Update" : "Create"} Project
          </Button>
        </div>
      </form>
      <Dialog open={recalcProjectId !== null} onOpenChange={(open) => { if (!open) { setRecalcProjectId(null); onSuccess(); toast({ title: "Project updated" }); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Project Start Date Changed</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This project has timeline milestones. Would you like to recalculate their due dates based on the new start date, or keep the current dates?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => { setRecalcProjectId(null); onSuccess(); toast({ title: "Project updated, milestone dates unchanged" }); }} data-testid="button-keep-dates">
              Keep Current Dates
            </Button>
            <Button onClick={() => { if (recalcProjectId) recalcMut.mutate(recalcProjectId); onSuccess(); }} disabled={recalcMut.isPending} data-testid="button-recalc-dates">
              {recalcMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <CalendarClock className="w-4 h-4 mr-1" />}
              Recalculate Dates
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Form>
  );
}

function ProjectAssignments({ projectId }: { projectId: number }) {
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

  const { data: allAssociates = [] } = useQuery<Associate[]>({
    queryKey: ["/api/associates"],
  });

  const assignedIds = new Set(assignments.map(a => a.associateId));
  const available = allAssociates.filter(a => !assignedIds.has(a.id) && a.status === "active");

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
      toast({ title: "Associate removed from project" });
    },
  });

  const associateMap = Object.fromEntries(allAssociates.map(a => [a.id, a]));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Users className="w-3 h-3" />
          {assignments.length} assigned
        </span>
        <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" data-testid={`button-assign-${projectId}`}>
              <UserPlus className="w-3 h-3 mr-1" />Assign
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Assign Associate</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Select value={selectedAssociateId} onValueChange={setSelectedAssociateId}>
                <SelectTrigger data-testid="select-assign-associate"><SelectValue placeholder="Select associate" /></SelectTrigger>
                <SelectContent>
                  {available.map(a => (
                    <SelectItem key={a.id} value={String(a.id)}>{a.name} ({a.role})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                step="0.01"
                placeholder="Hourly rate (optional)"
                value={assignRate}
                onChange={e => setAssignRate(e.target.value)}
                data-testid="input-assign-rate"
              />
              <Button
                className="w-full"
                disabled={!selectedAssociateId || createMutation.isPending}
                onClick={() => createMutation.mutate()}
                data-testid="button-confirm-assign"
              >
                Assign
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {assignments.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {assignments.map(a => {
            const assoc = associateMap[a.associateId];
            return (
              <Badge key={a.id} variant="secondary" className="text-xs gap-1 pr-1" data-testid={`badge-assignment-${a.id}`}>
                {assoc?.name || `#${a.associateId}`}
                {a.hourlyRate && <span className="opacity-60">${a.hourlyRate}/hr</span>}
                <button onClick={() => removeMutation.mutate(a.id)} className="ml-0.5 hover:bg-muted rounded-sm p-0.5">
                  <X className="w-2.5 h-2.5" />
                </button>
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
}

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
    } catch {
      return [];
    }
  }

  return content.split(/\r?\n/).map(l => l.replace(/^[-*•●◦▪▸▹►\d.)\]]+\s*/, "").trim()).filter(l => l.length > 0);
}

function ProjectTasksInline({ projectId }: { projectId: number }) {
  const [showForm, setShowForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?projectId=${projectId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: (title: string) => apiRequest("POST", "/api/tasks", { title, projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
      setTaskTitle("");
      setShowForm(false);
      toast({ title: "Task created" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
    },
  });

  const openTasks = tasks.filter(t => t.status !== "done");
  const doneCount = tasks.filter(t => t.status === "done").length;

  return (
    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <ListTodo className="w-3 h-3" />
          {openTasks.length} open{doneCount > 0 && `, ${doneCount} done`}
        </span>
        <div className="flex items-center gap-1">
          <input
            type="file"
            accept=".txt,.csv,.json,.md"
            className="hidden"
            id={`upload-tasks-${projectId}`}
            data-testid={`input-upload-tasks-${projectId}`}
            onChange={async (e) => {
              e.stopPropagation();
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
                toast({ title: "Upload failed", description: "Could not process the file.", variant: "destructive" });
              }
              setUploading(false);
              e.target.value = "";
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            disabled={uploading}
            onClick={(e) => {
              e.stopPropagation();
              document.getElementById(`upload-tasks-${projectId}`)?.click();
            }}
            data-testid={`button-upload-tasks-${projectId}`}
          >
            {uploading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}
            Upload
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={(e) => { e.stopPropagation(); setShowForm(!showForm); }}
            data-testid={`button-add-task-${projectId}`}
          >
            <Plus className="w-3 h-3 mr-1" />Add Task
          </Button>
        </div>
      </div>

      {showForm && (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <Input
            placeholder="Task title..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className="h-7 text-xs"
            data-testid={`input-quick-task-${projectId}`}
            onKeyDown={(e) => {
              if (e.key === "Enter" && taskTitle.trim()) createMutation.mutate(taskTitle.trim());
              if (e.key === "Escape") setShowForm(false);
            }}
            autoFocus
          />
          <Button
            size="sm"
            className="h-7 text-xs px-2"
            disabled={!taskTitle.trim() || createMutation.isPending}
            onClick={(e) => { e.stopPropagation(); createMutation.mutate(taskTitle.trim()); }}
            data-testid={`button-save-quick-task-${projectId}`}
          >
            Add
          </Button>
        </div>
      )}

      {openTasks.length > 0 && (
        <div className="space-y-0.5">
          {openTasks.slice(0, 5).map(task => (
            <div key={task.id} className="flex items-center gap-2 py-0.5" onClick={(e) => e.stopPropagation()}>
              <Checkbox
                checked={false}
                className="h-3.5 w-3.5"
                onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "done" })}
                data-testid={`checkbox-task-inline-${task.id}`}
              />
              <span className="text-xs truncate flex-1">{task.title}</span>
              {task.priority && task.priority !== "medium" && (
                <Badge variant="secondary" className={`text-[10px] px-1 py-0 ${getPriorityColor(task.priority)}`}>{task.priority}</Badge>
              )}
            </div>
          ))}
          {openTasks.length > 5 && (
            <p className="text-[10px] text-muted-foreground pl-5">+{openTasks.length - 5} more</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function Projects() {
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();

  const { data: projects = [], isLoading } = useQuery<Project[]>({ queryKey: ["/api/projects"] });
  const { data: clients = [] } = useQuery<Client[]>({ queryKey: ["/api/clients"] });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/projects/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Project updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Project deleted" });
    },
  });

  const filtered = projects.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const clientMap = Object.fromEntries(clients.map(c => [c.id, c.name]));

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-projects-title">Projects</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage client engagements and deliverables</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-project"><Plus className="w-4 h-4 mr-2" />New Project</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
            <ProjectForm clients={clients} onSuccess={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="input-search-projects" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36" data-testid="select-status-filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pipeline">Pipeline</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="on hold">On Hold</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <FolderKanban className="h-12 w-12 mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">No projects found</p>
          <p className="text-sm">Create a new project to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((project) => (
            <Card
              key={project.id}
              className="hover-elevate cursor-pointer transition-colors hover:border-primary/30"
              data-testid={`card-project-${project.id}`}
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {project.projectNumber && <span className="text-xs font-mono text-muted-foreground" data-testid={`text-project-number-${project.id}`}>{project.projectNumber}</span>}
                      <h3 className="font-medium text-sm text-primary" data-testid={`link-project-${project.id}`}>{project.name}</h3>
                      <Badge variant="secondary" className={getStatusColor(project.status || "pipeline")}>{project.status}</Badge>
                      {project.projectType && project.projectType !== "other" && <Badge variant="outline" className="text-xs">{PROJECT_TYPE_LABELS[project.projectType] || project.projectType}</Badge>}
                      <Badge variant="outline" className="text-xs">{project.contractType}</Badge>
                      <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
                    </div>
                    <p className="text-sm text-muted-foreground">{clientMap[project.clientId] || "Unknown Client"}</p>
                    {project.description && <p className="text-sm text-muted-foreground line-clamp-1">{project.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                      {project.budgetAmount && (
                        <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.budgetAmount)} contracted</span>
                      )}
                      {project.monthlyBillingAmount && (
                        <span className="flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo
                        </span>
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
                    {project.tags && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {project.tags.split(",").map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag.trim()}</Badge>)}
                      </div>
                    )}
                    <ProjectAssignments projectId={project.id} />
                    <ProjectTasksInline projectId={project.id} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Dialog open={editProject?.id === project.id} onOpenChange={(open) => !open && setEditProject(null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setEditProject(project)} data-testid={`button-edit-project-${project.id}`}>
                          Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader><DialogTitle>Edit Project</DialogTitle></DialogHeader>
                        {editProject && <ProjectForm clients={clients} project={editProject} onSuccess={() => setEditProject(null)} />}
                      </DialogContent>
                    </Dialog>
                    <Select value={project.status || "pipeline"} onValueChange={(val) => updateMutation.mutate({ id: project.id, data: { status: val } })}>
                      <SelectTrigger className="w-28" data-testid={`select-project-status-${project.id}`}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pipeline">Pipeline</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="on hold">On Hold</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="sm" onClick={() => deleteMutation.mutate(project.id)} data-testid={`button-delete-project-${project.id}`}>
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
