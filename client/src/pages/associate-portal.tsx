import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency, formatDate, getStatusColor } from "@/lib/formatters";
import {
  Clock, FolderKanban, Receipt, LogOut, Plus, Trash2, User, ArrowLeft, Eye,
  TrendingUp, DollarSign, Calendar, FileText, Send, ChevronDown, ChevronUp,
  Briefcase, Timer, CheckCircle2
} from "lucide-react";
import type { Associate, Project, Client, ProjectAssignment, AssociateInvoice, TimeEntry } from "@shared/schema";
import spsLogo from "@assets/fulllogo_transparent_nobuffer_copy_1772211201266.png";

export default function AssociatePortal({ user, onExitViewAs }: { user: any; onExitViewAs?: () => void }) {
  const [activeTab, setActiveTab] = useState<"time" | "projects" | "invoices">("time");
  const { toast } = useToast();
  const isViewingAs = !!onExitViewAs;

  const { data: associate } = useQuery<Associate>({
    queryKey: ["/api/associates", user.associateId],
    enabled: !!user.associateId,
    staleTime: 0,
  });

  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/associates", user.associateId, "assignments"],
    enabled: !!user.associateId,
    staleTime: 0,
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
    staleTime: 0,
  });

  const { data: entries = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/associates", user.associateId, "time-entries"],
    enabled: !!user.associateId,
    staleTime: 0,
  });

  const { data: invoices = [] } = useQuery<AssociateInvoice[]>({
    queryKey: ["/api/associates", user.associateId, "invoices"],
    enabled: !!user.associateId,
    staleTime: 0,
  });

  async function handleLogout() {
    await apiRequest("POST", "/api/auth/logout");
    queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
  }

  if (!associate) return null;

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));
  const assignedProjects = assignments.map(a => projectMap[a.projectId]).filter((p): p is Project => !!p);
  const activeProjects = assignedProjects.filter(p => p.status === "active");

  const totalHours = entries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekHours = entries.filter(e => new Date(e.date) >= weekStart).reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);
  const monthHours = entries.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);

  const totalEarned = invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);
  const totalPending = invoices.filter(i => i.status !== "paid").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);

  const tabs = [
    { id: "time" as const, label: "Time Tracking", icon: Timer, count: entries.length },
    { id: "projects" as const, label: "My Projects", icon: Briefcase, count: assignedProjects.length },
    { id: "invoices" as const, label: "Invoices", icon: FileText, count: invoices.length },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/30 to-background">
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

      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={spsLogo} alt="SPS" className="h-9 object-contain" data-testid="img-portal-logo" />
            <div className="h-8 w-px bg-border" />
            <div>
              <h1 className="font-semibold text-lg" data-testid="text-portal-name">{associate.name}</h1>
              <p className="text-sm text-muted-foreground">{associate.role} · {associate.entity}</p>
            </div>
          </div>
          {!isViewingAs && (
            <Button variant="outline" size="sm" onClick={handleLogout} data-testid="button-logout">
              <LogOut className="w-4 h-4 mr-1.5" />Sign Out
            </Button>
          )}
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-200/50 dark:border-blue-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <p className="text-xs font-medium text-muted-foreground">This Week</p>
              </div>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300" data-testid="text-portal-week-hours">{weekHours.toFixed(1)}<span className="text-sm font-normal ml-1">hrs</span></p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-violet-500/5 to-violet-500/10 border-violet-200/50 dark:border-violet-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <p className="text-xs font-medium text-muted-foreground">This Month</p>
              </div>
              <p className="text-2xl font-bold text-violet-700 dark:text-violet-300" data-testid="text-portal-month-hours">{monthHours.toFixed(1)}<span className="text-sm font-normal ml-1">hrs</span></p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 border-emerald-200/50 dark:border-emerald-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs font-medium text-muted-foreground">Earned</p>
              </div>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300" data-testid="text-portal-earned">{formatCurrency(totalEarned)}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-amber-500/5 to-amber-500/10 border-amber-200/50 dark:border-amber-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <p className="text-xs font-medium text-muted-foreground">Pending</p>
              </div>
              <p className="text-2xl font-bold text-amber-700 dark:text-amber-300" data-testid="text-portal-pending">{formatCurrency(totalPending)}</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`tab-portal-${tab.id}`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <Badge variant="secondary" className="text-[10px] h-5 px-1.5 ml-0.5">{tab.count}</Badge>
              )}
            </button>
          ))}
        </div>

        {activeTab === "time" && (
          <PortalTimeTracking
            associate={associate}
            entries={entries}
            assignments={assignments}
            projectMap={projectMap}
            activeProjects={activeProjects}
          />
        )}
        {activeTab === "projects" && (
          <PortalProjects assignments={assignments} projectMap={projectMap} />
        )}
        {activeTab === "invoices" && (
          <PortalInvoices
            associate={associate}
            invoices={invoices}
            projectMap={projectMap}
            assignments={assignments}
          />
        )}
      </div>
    </div>
  );
}

function PortalTimeTracking({
  associate, entries, assignments, projectMap, activeProjects
}: {
  associate: Associate;
  entries: TimeEntry[];
  assignments: ProjectAssignment[];
  projectMap: Record<number, Project>;
  activeProjects: Project[];
}) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [billable, setBillable] = useState(true);
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/time-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "time-entries"] });
      setDuration("");
      setDescription("");
      toast({ title: "Time logged successfully" });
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

  const groupedByDate = entries.reduce((acc, e) => {
    const key = e.date;
    if (!acc[key]) acc[key] = [];
    acc[key].push(e);
    return acc;
  }, {} as Record<string, TimeEntry[]>);

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="w-4 h-4" />Log Time
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-portal-date" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Project</label>
              {activeProjects.length === 0 ? (
                <p className="text-sm text-muted-foreground italic mt-2">No active projects assigned.</p>
              ) : (
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger data-testid="select-portal-project"><SelectValue placeholder="Select project..." /></SelectTrigger>
                  <SelectContent>
                    {activeProjects.map(p => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Hours</label>
              <Input type="number" step="0.25" min="0" placeholder="0.0" value={duration} onChange={(e) => setDuration(e.target.value)} data-testid="input-portal-hours" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Input placeholder="What did you work on?" value={description} onChange={(e) => setDescription(e.target.value)} data-testid="input-portal-desc" />
          </div>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={billable} onCheckedChange={(v) => setBillable(!!v)} data-testid="checkbox-portal-billable" />
              Billable
            </label>
            <Button disabled={!selectedProject || !duration || createMutation.isPending} onClick={handleSubmit} data-testid="button-portal-log">
              <Plus className="w-4 h-4 mr-1.5" />{createMutation.isPending ? "Saving..." : "Log Time"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {sortedDates.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground">Recent Entries</h3>
          {sortedDates.slice(0, 7).map(dateKey => {
            const dayEntries = groupedByDate[dateKey];
            const dayTotal = dayEntries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);
            return (
              <Card key={dateKey}>
                <CardContent className="p-0">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-muted/30 border-b">
                    <span className="text-sm font-medium">{formatDate(dateKey)}</span>
                    <Badge variant="secondary" className="text-xs">{dayTotal.toFixed(1)} hrs</Badge>
                  </div>
                  <div className="divide-y">
                    {dayEntries.map(entry => (
                      <div key={entry.id} className="flex items-center gap-3 px-4 py-3 group hover:bg-muted/20 transition-colors" data-testid={`portal-entry-${entry.id}`}>
                        <div className={`w-2 h-2 rounded-full shrink-0 ${entry.billable ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                        <span className="text-sm font-medium w-14 shrink-0">{parseFloat(entry.duration || "0").toFixed(1)}h</span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-medium">{projectMap[entry.projectId]?.name || `Project #${entry.projectId}`}</span>
                          {entry.description && <p className="text-xs text-muted-foreground truncate">{entry.description}</p>}
                        </div>
                        {!entry.billable && <Badge variant="outline" className="text-[10px] shrink-0">Non-billable</Badge>}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-1.5 h-auto opacity-0 group-hover:opacity-100 shrink-0"
                          onClick={() => deleteMutation.mutate(entry.id)}
                          data-testid={`button-portal-delete-${entry.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PortalProjects({
  assignments, projectMap
}: {
  assignments: ProjectAssignment[];
  projectMap: Record<number, Project>;
}) {
  const { data: clients = [] } = useQuery<Client[]>({ queryKey: ["/api/clients"] });
  const clientMap = Object.fromEntries(clients.map(c => [c.id, c]));

  if (assignments.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
            <Briefcase className="w-8 h-8 text-muted-foreground/50" />
          </div>
          <h3 className="font-semibold mb-1">No Projects Yet</h3>
          <p className="text-sm text-muted-foreground">You haven't been assigned to any projects.</p>
        </CardContent>
      </Card>
    );
  }

  const active = assignments.filter(a => projectMap[a.projectId]?.status === "active");
  const other = assignments.filter(a => projectMap[a.projectId]?.status !== "active");

  function renderProjectCard(a: ProjectAssignment) {
    const project = projectMap[a.projectId];
    if (!project) return null;
    const client = clientMap[project.clientId];
    return (
      <Card key={a.id} className="hover:shadow-md transition-shadow" data-testid={`portal-project-${project.id}`}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-sm">{project.name}</h3>
                <Badge variant="secondary" className={`text-[10px] ${getStatusColor(project.status || "pipeline")}`}>{project.status}</Badge>
              </div>
              {client && <p className="text-xs text-muted-foreground mb-2">{client.name}</p>}
              {project.description && <p className="text-xs text-muted-foreground line-clamp-2">{project.description}</p>}
            </div>
            <div className="text-right shrink-0 space-y-1">
              {a.role && <Badge variant="outline" className="text-[10px]">{a.role}</Badge>}
              {a.hourlyRate && (
                <p className="text-xs font-medium text-muted-foreground">{formatCurrency(a.hourlyRate)}/hr</p>
              )}
            </div>
          </div>
          {(project.startDate || project.endDate) && (
            <div className="flex items-center gap-1.5 mt-3 text-xs text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" />
              {project.startDate && <span>{formatDate(project.startDate)}</span>}
              {project.startDate && project.endDate && <span>-</span>}
              {project.endDate && <span>{formatDate(project.endDate)}</span>}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {active.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />Active Projects ({active.length})
          </h3>
          <div className="grid gap-3">{active.map(renderProjectCard)}</div>
        </div>
      )}
      {other.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">Other Projects ({other.length})</h3>
          <div className="grid gap-3">{other.map(renderProjectCard)}</div>
        </div>
      )}
    </div>
  );
}

function PortalInvoices({
  associate, invoices, projectMap, assignments
}: {
  associate: Associate;
  invoices: AssociateInvoice[];
  projectMap: Record<number, Project>;
  assignments: ProjectAssignment[];
}) {
  const [showForm, setShowForm] = useState(false);
  const assignedProjects = assignments.map(a => projectMap[a.projectId]).filter((p): p is Project => !!p);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-muted-foreground">Your Invoices</h3>
        <Button
          size="sm"
          onClick={() => setShowForm(!showForm)}
          data-testid="button-new-invoice"
        >
          {showForm ? (
            <><ChevronUp className="w-4 h-4 mr-1.5" />Cancel</>
          ) : (
            <><Plus className="w-4 h-4 mr-1.5" />Submit Invoice</>
          )}
        </Button>
      </div>

      {showForm && (
        <InvoiceForm
          associate={associate}
          projects={assignedProjects}
          onSuccess={() => setShowForm(false)}
        />
      )}

      {invoices.length === 0 && !showForm ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <FileText className="w-8 h-8 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold mb-1">No Invoices Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Submit your first invoice for payment.</p>
            <Button size="sm" onClick={() => setShowForm(true)} data-testid="button-first-invoice">
              <Plus className="w-4 h-4 mr-1.5" />Submit Invoice
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {invoices.map(inv => {
            const project = inv.projectId ? projectMap[inv.projectId] : null;
            return (
              <Card key={inv.id} className="hover:shadow-sm transition-shadow" data-testid={`portal-invoice-${inv.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      inv.status === "paid" ? "bg-emerald-500/10" :
                      inv.status === "approved" ? "bg-blue-500/10" :
                      "bg-amber-500/10"
                    }`}>
                      {inv.status === "paid" ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Receipt className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-semibold">
                          {inv.invoiceNumber || `INV-${inv.id}`}
                        </span>
                        <Badge variant="secondary" className={`text-[10px] ${getStatusColor(inv.status || "pending")}`}>
                          {inv.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(inv.date)}
                        {project && <span className="ml-1.5">· {project.name}</span>}
                      </p>
                      {inv.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{inv.description}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">{formatCurrency(inv.amount)}</p>
                      {inv.paidDate && <p className="text-[10px] text-muted-foreground mt-0.5">Paid {formatDate(inv.paidDate)}</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InvoiceForm({
  associate, projects, onSuccess
}: {
  associate: Associate;
  projects: Project[];
  onSuccess: () => void;
}) {
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [amount, setAmount] = useState("");
  const [projectId, setProjectId] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const { toast } = useToast();

  const submitMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/associate-invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
      toast({ title: "Invoice submitted", description: "Your invoice has been submitted for review." });
      onSuccess();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to submit invoice. Please try again.", variant: "destructive" });
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || !date) return;
    submitMutation.mutate({
      associateId: associate.id,
      invoiceNumber: invoiceNumber || null,
      date,
      amount,
      projectId: projectId ? Number(projectId) : null,
      description: description || null,
      notes: notes || null,
      status: "pending",
    });
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Send className="w-4 h-4" />Submit Invoice for Payment
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Invoice Number</label>
              <Input placeholder="e.g., INV-001" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} data-testid="input-inv-number" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Date</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required data-testid="input-inv-date" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Amount ($)</label>
              <Input type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required data-testid="input-inv-amount" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Project (optional)</label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger data-testid="select-inv-project"><SelectValue placeholder="Select project..." /></SelectTrigger>
              <SelectContent>
                {projects.map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Description</label>
            <Textarea
              placeholder="Describe the work covered by this invoice..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[80px]"
              data-testid="input-inv-description"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Notes (optional)</label>
            <Input placeholder="Any additional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="input-inv-notes" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onSuccess} data-testid="button-cancel-invoice">Cancel</Button>
            <Button type="submit" disabled={!amount || !date || submitMutation.isPending} data-testid="button-submit-invoice">
              <Send className="w-4 h-4 mr-1.5" />{submitMutation.isPending ? "Submitting..." : "Submit Invoice"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
