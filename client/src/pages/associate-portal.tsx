import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency, formatDate, getStatusColor } from "@/lib/formatters";
import { Clock, FolderKanban, Receipt, LogOut, Plus, Trash2, User, ArrowLeft, Eye } from "lucide-react";
import type { Associate, Project, ProjectAssignment, AssociateInvoice, TimeEntry } from "@shared/schema";

export default function AssociatePortal({ user, onExitViewAs }: { user: any; onExitViewAs?: () => void }) {
  const [activeTab, setActiveTab] = useState<"time" | "projects" | "invoices">("time");
  const { toast } = useToast();
  const isViewingAs = !!onExitViewAs;

  const { data: associate } = useQuery<Associate>({
    queryKey: ["/api/associates", user.associateId],
    enabled: !!user.associateId,
  });

  async function handleLogout() {
    await apiRequest("POST", "/api/auth/logout");
    queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
  }

  if (!associate) return null;

  return (
    <div className="min-h-screen bg-background">
      {isViewingAs && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
            <Eye className="w-4 h-4" />
            <span>Viewing as <strong>{associate.name}</strong></span>
          </div>
          <Button variant="outline" size="sm" onClick={onExitViewAs} className="h-7 text-xs" data-testid="button-exit-view-as">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />Back to Admin
          </Button>
        </div>
      )}
      <header className="border-b px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-sm" data-testid="text-portal-name">{associate.name}</h1>
            <p className="text-xs text-muted-foreground">{associate.role} - {associate.entity}</p>
          </div>
        </div>
        {!isViewingAs && (
          <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-logout">
            <LogOut className="w-4 h-4 mr-1" />Sign Out
          </Button>
        )}
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-2 border-b">
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "time" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            onClick={() => setActiveTab("time")}
            data-testid="tab-portal-time"
          >
            <Clock className="w-4 h-4 inline mr-1.5" />Time Tracking
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "projects" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            onClick={() => setActiveTab("projects")}
            data-testid="tab-portal-projects"
          >
            <FolderKanban className="w-4 h-4 inline mr-1.5" />My Projects
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "invoices" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            onClick={() => setActiveTab("invoices")}
            data-testid="tab-portal-invoices"
          >
            <Receipt className="w-4 h-4 inline mr-1.5" />My Invoices
          </button>
        </div>

        {activeTab === "time" && <PortalTimeTracking associate={associate} />}
        {activeTab === "projects" && <PortalProjects associateId={associate.id} />}
        {activeTab === "invoices" && <PortalInvoices associateId={associate.id} />}
      </div>
    </div>
  );
}

function PortalTimeTracking({ associate }: { associate: Associate }) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [billable, setBillable] = useState(true);
  const { toast } = useToast();

  const { data: entries = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/associates", associate.id, "time-entries"],
  });

  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/associates", associate.id, "assignments"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));
  const assignedActiveProjects = assignments
    .map(a => projectMap[a.projectId])
    .filter((p): p is Project => !!p && p.status === "active");

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/time-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "time-entries"] });
      setDuration("");
      setDescription("");
      toast({ title: "Time logged" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/time-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "time-entries"] });
      toast({ title: "Entry removed" });
    },
  });

  function handleSubmit() {
    if (!selectedProject || !duration) return;
    const assignment = assignments.find(a => a.projectId === Number(selectedProject));
    createMutation.mutate({
      projectId: Number(selectedProject),
      associateId: associate.id,
      date,
      duration,
      description: description || null,
      billable,
      rate: assignment?.hourlyRate || null,
      performedByEntity: associate.entity || "SPS",
    });
  }

  const totalHours = entries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);
  const thisWeekEntries = entries.filter(e => {
    const entryDate = new Date(e.date);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return entryDate >= weekStart;
  });
  const weekHours = thisWeekEntries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">This Week</p>
            <p className="text-2xl font-bold" data-testid="text-portal-week-hours">{weekHours.toFixed(1)} hrs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">All Time</p>
            <p className="text-2xl font-bold" data-testid="text-portal-total-hours">{totalHours.toFixed(1)} hrs</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Log Time</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-portal-date" />
            </div>
            <div>
              <label className="text-xs font-medium">Hours</label>
              <Input type="number" step="0.25" min="0" placeholder="0.0" value={duration} onChange={(e) => setDuration(e.target.value)} data-testid="input-portal-hours" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Project</label>
            {assignedActiveProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">No active assigned projects.</p>
            ) : (
              <Select value={selectedProject} onValueChange={setSelectedProject}>
                <SelectTrigger data-testid="select-portal-project"><SelectValue placeholder="Select project..." /></SelectTrigger>
                <SelectContent>
                  {assignedActiveProjects.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div>
            <label className="text-xs font-medium">Description</label>
            <Input placeholder="What did you work on?" value={description} onChange={(e) => setDescription(e.target.value)} data-testid="input-portal-desc" />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={billable} onCheckedChange={(v) => setBillable(!!v)} data-testid="checkbox-portal-billable" />
              Billable
            </label>
            <Button disabled={!selectedProject || !duration || createMutation.isPending} onClick={handleSubmit} data-testid="button-portal-log">
              <Plus className="w-4 h-4 mr-1" />Log Time
            </Button>
          </div>
        </CardContent>
      </Card>

      {entries.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Entries</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {entries.slice(0, 20).map(entry => (
                <div key={entry.id} className="flex items-center gap-3 py-2 border-b last:border-0 group" data-testid={`portal-entry-${entry.id}`}>
                  <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground shrink-0 w-24">{formatDate(entry.date)}</span>
                  <span className="text-sm font-medium shrink-0 w-16">{parseFloat(entry.duration || "0").toFixed(1)}h</span>
                  <span className="text-sm truncate flex-1">{projectMap[entry.projectId]?.name || `Project #${entry.projectId}`}</span>
                  {entry.description && <span className="text-sm text-muted-foreground truncate max-w-[200px]">{entry.description}</span>}
                  {!entry.billable && <Badge variant="outline" className="text-xs">Non-billable</Badge>}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-1 opacity-0 group-hover:opacity-100 shrink-0"
                    onClick={() => deleteMutation.mutate(entry.id)}
                    data-testid={`button-portal-delete-${entry.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PortalProjects({ associateId }: { associateId: number }) {
  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/associates", associateId, "assignments"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));

  return (
    <div className="space-y-4">
      {assignments.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No project assignments yet.</p>
          </CardContent>
        </Card>
      ) : (
        assignments.map(a => {
          const project = projectMap[a.projectId];
          if (!project) return null;
          return (
            <Card key={a.id} data-testid={`portal-project-${project.id}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FolderKanban className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm truncate">{project.name}</h3>
                      {project.description && <p className="text-xs text-muted-foreground truncate">{project.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="secondary" className={`text-xs ${getStatusColor(project.status || "pipeline")}`}>{project.status}</Badge>
                    {a.role && <Badge variant="outline" className="text-xs">{a.role}</Badge>}
                    {a.hourlyRate && <span className="text-xs text-muted-foreground">${a.hourlyRate}/hr</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}

function PortalInvoices({ associateId }: { associateId: number }) {
  const { data: invoices = [] } = useQuery<AssociateInvoice[]>({
    queryKey: ["/api/associates", associateId, "invoices"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));

  const totalPaid = invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);
  const totalPending = invoices.filter(i => i.status !== "paid").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold" data-testid="text-portal-pending">{formatCurrency(totalPending)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Paid</p>
            <p className="text-2xl font-bold" data-testid="text-portal-paid">{formatCurrency(totalPaid)}</p>
          </CardContent>
        </Card>
      </div>

      {invoices.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <Receipt className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No invoices yet.</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-2">
              {invoices.map(inv => (
                <div key={inv.id} className="flex items-center gap-3 py-2 border-b last:border-0" data-testid={`portal-invoice-${inv.id}`}>
                  <Receipt className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-sm truncate flex-1">
                    {inv.invoiceNumber || inv.description || `Invoice #${inv.id}`}
                    {inv.projectId && projectMap[inv.projectId] && (
                      <span className="text-muted-foreground ml-1">({projectMap[inv.projectId].name})</span>
                    )}
                  </span>
                  <span className="text-sm text-muted-foreground">{formatDate(inv.date)}</span>
                  <span className="text-sm font-medium">{formatCurrency(inv.amount)}</span>
                  <Badge variant="secondary" className={`text-xs ${getStatusColor(inv.status || "pending")}`}>
                    {inv.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
