import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft, Plus, Calendar, DollarSign, MapPin, Globe, Mail, Phone,
  FolderKanban, ListTodo, Users, FileText, Trash2, Clock, Building2, Upload, Loader2,
} from "lucide-react";
import { getStatusColor, formatCurrency, formatDate, getPriorityColor } from "@/lib/formatters";
import { Link, useRoute } from "wouter";
import type { Client, Contact, Project, Task } from "@shared/schema";

import apTritonLogo from "@assets/image_1772154110057.jpeg";
import lindaFireLogo from "@assets/MagicEraser_260201_195444_1772154165379.png";
import fdacLogo from "@assets/fdac_logo_1772154199546.jpg";
import placerCountyLogo from "@assets/PCFD_Logo_1772154247272.png";
import csfaLogo from "@assets/image_1772154299532.png";
import sacFireLogo from "@assets/image_1772154335732.jpeg";
import cameronParkLogo from "@assets/image_1772154383054.jpeg";
import folsomLogo from "@assets/image_1772154401055.png";
import tribalFireLogo from "@assets/RedHawk_Logo_Transparent_1772154541122.png";
import spsLogo from "@assets/fulllogo_transparent_nobuffer_copy_1772156313728.png";

const clientLogos: Record<string, string> = {
  "AP Triton": apTritonLogo,
  "Linda Fire District": lindaFireLogo,
  "FDAC": fdacLogo,
  "Placer County": placerCountyLogo,
  "CSFA": csfaLogo,
  "Sacramento Fire Department": sacFireLogo,
  "Cameron Park": cameronParkLogo,
  "Folsom": folsomLogo,
  "Tribal Fire": tribalFireLogo,
  "Strategic Public Safety Solutions": spsLogo,
};

function parseTasksFromFile(content: string, filename: string): string[] {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "csv") {
    const lines = content.split(/\r?\n/).filter(l => l.trim());
    if (lines.length === 0) return [];
    const header = lines[0].toLowerCase();
    const hasHeader = header.includes("task") || header.includes("title") || header.includes("name");
    return (hasHeader ? lines.slice(1) : lines).map(line => line.split(",").map(p => p.trim().replace(/^["']|["']$/g, ""))[0]).filter(t => t.length > 0);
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

function ClientProjectTasks({ project }: { project: Project }) {
  const [showForm, setShowForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", project.id],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?projectId=${project.id}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: (title: string) => apiRequest("POST", "/api/tasks", { title, projectId: project.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task deleted" });
    },
  });

  const openTasks = tasks.filter(t => t.status !== "done");
  const doneTasks = tasks.filter(t => t.status === "done");

  return (
    <Card data-testid={`card-client-project-${project.id}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href={`/projects/${project.id}`} className="text-sm font-medium hover:underline text-primary" data-testid={`link-client-project-${project.id}`}>
              {project.name}
            </Link>
            <Badge variant="secondary" className={`text-xs ${getStatusColor(project.status || "pipeline")}`}>{project.status}</Badge>
            <Badge variant="outline" className="text-xs">{project.contractType}</Badge>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="file"
              accept=".txt,.csv,.json,.md"
              className="hidden"
              id={`upload-client-tasks-${project.id}`}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                try {
                  const content = await file.text();
                  const parsed = parseTasksFromFile(content, file.name);
                  if (parsed.length === 0) {
                    toast({ title: "No tasks found", variant: "destructive" });
                    setUploading(false); e.target.value = ""; return;
                  }
                  const res = await apiRequest("POST", "/api/tasks/bulk", { projectId: project.id, tasks: parsed });
                  const result = await res.json();
                  queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
                  queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/today"] });
                  toast({ title: `${result.count} tasks imported` });
                } catch { toast({ title: "Upload failed", variant: "destructive" }); }
                setUploading(false); e.target.value = "";
              }}
            />
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" disabled={uploading}
              onClick={() => document.getElementById(`upload-client-tasks-${project.id}`)?.click()}
              data-testid={`button-upload-client-tasks-${project.id}`}
            >
              {uploading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}Upload
            </Button>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs"
              onClick={() => setShowForm(!showForm)}
              data-testid={`button-add-client-task-${project.id}`}
            >
              <Plus className="w-3 h-3 mr-1" />Add Task
            </Button>
          </div>
        </div>
        {project.description && <p className="text-xs text-muted-foreground mt-1">{project.description}</p>}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
          {project.budgetAmount && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.budgetAmount)}</span>}
          {project.monthlyBillingAmount && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo</span>}
          {project.hourlyRate && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${project.hourlyRate}/hr</span>}
          <span className="flex items-center gap-1"><ListTodo className="w-3 h-3" />{openTasks.length} open{doneTasks.length > 0 && `, ${doneTasks.length} done`}</span>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        {showForm && (
          <div className="flex gap-2">
            <Input placeholder="Task title..." value={taskTitle} onChange={e => setTaskTitle(e.target.value)}
              className="h-7 text-xs" data-testid={`input-client-task-${project.id}`} autoFocus
              onKeyDown={e => { if (e.key === "Enter" && taskTitle.trim()) createMutation.mutate(taskTitle.trim()); if (e.key === "Escape") setShowForm(false); }}
            />
            <Button size="sm" className="h-7 text-xs px-2" disabled={!taskTitle.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate(taskTitle.trim())} data-testid={`button-save-client-task-${project.id}`}
            >Add</Button>
          </div>
        )}

        {openTasks.length > 0 && (
          <div className="space-y-0.5">
            {openTasks.map(task => (
              <div key={task.id} className="flex items-center gap-2 py-1 px-1 rounded hover:bg-muted/50" data-testid={`client-task-${task.id}`}>
                <Checkbox checked={false} className="h-3.5 w-3.5"
                  onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "done" })}
                />
                <span className="text-xs flex-1 truncate">{task.title}</span>
                {task.priority && task.priority !== "medium" && (
                  <Badge variant="secondary" className={`text-[10px] px-1 py-0 ${getPriorityColor(task.priority)}`}>{task.priority}</Badge>
                )}
                {task.dueDate && <span className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Calendar className="w-2.5 h-2.5" />{formatDate(task.dueDate)}</span>}
                <Select value={task.status || "todo"} onValueChange={val => toggleMutation.mutate({ id: task.id, status: val })}>
                  <SelectTrigger className="w-24 h-5 text-[10px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => deleteMutation.mutate(task.id)}>
                  <Trash2 className="w-2.5 h-2.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {doneTasks.length > 0 && (
          <div className="border-t pt-1">
            <p className="text-[10px] font-medium text-muted-foreground mb-1">Completed ({doneTasks.length})</p>
            {doneTasks.slice(0, 3).map(task => (
              <div key={task.id} className="flex items-center gap-2 py-0.5 px-1 opacity-50">
                <Checkbox checked={true} className="h-3.5 w-3.5"
                  onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "todo" })}
                />
                <span className="text-xs line-through flex-1">{task.title}</span>
              </div>
            ))}
            {doneTasks.length > 3 && <p className="text-[10px] text-muted-foreground pl-5">+{doneTasks.length - 3} more</p>}
          </div>
        )}

        {openTasks.length === 0 && doneTasks.length === 0 && !showForm && (
          <p className="text-xs text-muted-foreground text-center py-2">No tasks yet</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ClientDetail() {
  const [, params] = useRoute("/clients/:id");
  const clientId = Number(params?.id);
  const { toast } = useToast();

  const { data: client, isLoading } = useQuery<Client>({
    queryKey: ["/api/clients", clientId],
    queryFn: async () => {
      const res = await fetch(`/api/clients/${clientId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!clientId,
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/clients", clientId, "contacts"],
    queryFn: async () => {
      const res = await fetch(`/api/clients/${clientId}/contacts`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!clientId,
  });

  const { data: allProjects = [] } = useQuery<Project[]>({ queryKey: ["/api/projects"] });
  const clientProjects = allProjects.filter(p => p.clientId === clientId);

  if (isLoading) {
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

  if (!client) {
    return (
      <div className="p-6">
        <Link href="/clients" className="text-sm text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />Back to Clients
        </Link>
        <p className="mt-4 text-muted-foreground">Client not found.</p>
      </div>
    );
  }

  const logo = clientLogos[client.name];

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href="/clients" className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-clients">
          <ArrowLeft className="w-4 h-4" />Back to Clients
        </Link>
        <div className="flex items-center gap-4">
          {logo ? (
            <img src={logo} alt={client.name} className="w-14 h-14 rounded-lg object-contain bg-white border" />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
              <Building2 className="w-7 h-7 text-muted-foreground" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-client-detail-name">{client.name}</h1>
              <Badge variant="secondary" className={getStatusColor(client.contractStatus || "prospect")}>{client.contractStatus}</Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
              {client.address && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{client.address}</span>}
              {client.website && (
                <a href={client.website.startsWith("http") ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline">
                  <Globe className="w-3.5 h-3.5" />{client.website}
                </a>
              )}
              {client.billingTerms && <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />{client.billingTerms}</span>}
            </div>
            {client.notes && <p className="text-sm text-muted-foreground mt-2">{client.notes}</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <FolderKanban className="w-5 h-5" />
              Projects
              <Badge variant="secondary">{clientProjects.length}</Badge>
            </h2>
          </div>

          {clientProjects.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <FolderKanban className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No projects yet for this client</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {clientProjects.map(project => (
                <ClientProjectTasks key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card data-testid="card-client-contacts">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                Contacts
                <Badge variant="secondary" className="ml-1">{contacts.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {client.contactName && (
                <div className="pb-2 mb-2 border-b">
                  <p className="text-sm font-medium">{client.contactName}</p>
                  {client.contactTitle && <p className="text-xs text-muted-foreground">{client.contactTitle}</p>}
                  <div className="flex flex-col gap-1 mt-1">
                    {client.contactEmail && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="w-3 h-3" />{client.contactEmail}</span>}
                    {client.contactPhone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3" />{client.contactPhone}</span>}
                  </div>
                </div>
              )}
              {contacts.length === 0 && !client.contactName ? (
                <p className="text-sm text-muted-foreground text-center py-3">No contacts added</p>
              ) : (
                <div className="space-y-2">
                  {contacts.map(c => (
                    <div key={c.id} className="py-1.5" data-testid={`client-contact-${c.id}`}>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{c.name}</p>
                        {c.isPrimary && <Badge variant="secondary" className="text-[10px] px-1">Primary</Badge>}
                      </div>
                      {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                      <div className="flex flex-col gap-0.5 mt-0.5">
                        {c.email && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="w-2.5 h-2.5" />{c.email}</span>}
                        {c.phone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="w-2.5 h-2.5" />{c.phone}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Projects</span>
                <span className="font-medium">{clientProjects.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active</span>
                <span className="font-medium">{clientProjects.filter(p => p.status === "active").length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contacts</span>
                <span className="font-medium">{contacts.length + (client.contactName ? 1 : 0)}</span>
              </div>
              {client.billingTerms && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Billing</span>
                  <span className="font-medium">{client.billingTerms}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
