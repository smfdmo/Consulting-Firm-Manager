import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/formatters";
import {
  ArrowLeft, Plus, Trash2, Users, AlertTriangle, Phone, MapPin,
  Building2, Shield, Truck, FileText, TrendingUp, GripVertical,
} from "lucide-react";
import type {
  SocReport, CommunityProfile, RiskAssessment, CallVolumeData,
  DeploymentAnalysis, StaffingScenario, ApparatusInventory,
  StationAnalysis, ComplianceBenchmark, SocSection, Project,
} from "@shared/schema";

function useSocReport(projectId: number) {
  return useQuery<SocReport | null>({
    queryKey: ["/api/projects", projectId, "soc-report"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/soc-report`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!projectId,
  });
}

function CommunityProfileTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: "", label: "", value: "", year: "", projectedGrowth: "", notes: "" });

  const { data: items = [] } = useQuery<CommunityProfile[]>({
    queryKey: ["/api/soc-reports", reportId, "community-profiles"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/community-profiles`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/community-profiles`, {
      ...form,
      year: form.year ? parseInt(form.year) : null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "community-profiles"] });
      setOpen(false);
      setForm({ category: "", label: "", value: "", year: "", projectedGrowth: "", notes: "" });
      toast({ title: "Community profile entry added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/community-profiles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "community-profiles"] });
      toast({ title: "Entry deleted" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Users className="w-5 h-5" />Community Profile
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-community-profile"><Plus className="w-3.5 h-3.5 mr-1" />Add Entry</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Community Profile Entry</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Category (e.g., Demographics, Economy)" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} data-testid="input-cp-category" />
              <Input placeholder="Label *" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} data-testid="input-cp-label" />
              <Input placeholder="Value" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} data-testid="input-cp-value" />
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Year" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} data-testid="input-cp-year" />
                <Input placeholder="Projected Growth" value={form.projectedGrowth} onChange={e => setForm({ ...form, projectedGrowth: e.target.value })} data-testid="input-cp-growth" />
              </div>
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-cp-notes" />
              <Button className="w-full" disabled={!form.label.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-community-profile">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No community profile data yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-cp-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.label}</span>
                      {item.category && <Badge variant="secondary" className="text-xs">{item.category}</Badge>}
                      {item.year && <Badge variant="outline" className="text-xs">{item.year}</Badge>}
                    </div>
                    {item.value && <p className="text-sm text-muted-foreground mt-1">{item.value}</p>}
                    {item.projectedGrowth && <p className="text-xs text-muted-foreground mt-0.5">Growth: {item.projectedGrowth}</p>}
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-cp-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function RiskAssessmentTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ hazardType: "", probability: "medium", impact: "medium", riskLevel: "", mitigation: "", notes: "" });

  const { data: items = [] } = useQuery<RiskAssessment[]>({
    queryKey: ["/api/soc-reports", reportId, "risk-assessments"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/risk-assessments`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/risk-assessments`, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "risk-assessments"] });
      setOpen(false);
      setForm({ hazardType: "", probability: "medium", impact: "medium", riskLevel: "", mitigation: "", notes: "" });
      toast({ title: "Risk assessment added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/risk-assessments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "risk-assessments"] });
      toast({ title: "Entry deleted" });
    },
  });

  function getRiskColor(level: string | null) {
    switch (level) {
      case "high": return "bg-red-500/10 text-red-700 dark:text-red-400";
      case "medium": return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
      case "low": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
      default: return "";
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />Risk Assessment
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-risk"><Plus className="w-3.5 h-3.5 mr-1" />Add Risk</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Risk Assessment</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Hazard Type *" value={form.hazardType} onChange={e => setForm({ ...form, hazardType: e.target.value })} data-testid="input-risk-hazard" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Probability</label>
                  <Select value={form.probability} onValueChange={v => setForm({ ...form, probability: v })}>
                    <SelectTrigger data-testid="select-risk-probability"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Impact</label>
                  <Select value={form.impact} onValueChange={v => setForm({ ...form, impact: v })}>
                    <SelectTrigger data-testid="select-risk-impact"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Input placeholder="Risk Level" value={form.riskLevel} onChange={e => setForm({ ...form, riskLevel: e.target.value })} data-testid="input-risk-level" />
              <Textarea placeholder="Mitigation Strategy" value={form.mitigation} onChange={e => setForm({ ...form, mitigation: e.target.value })} data-testid="input-risk-mitigation" />
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-risk-notes" />
              <Button className="w-full" disabled={!form.hazardType.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-risk">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No risk assessments yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-risk-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.hazardType}</span>
                      {item.riskLevel && <Badge variant="secondary" className={`text-xs ${getRiskColor(item.riskLevel)}`}>{item.riskLevel}</Badge>}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.probability && <span>Probability: {item.probability}</span>}
                      {item.impact && <span>Impact: {item.impact}</span>}
                    </div>
                    {item.mitigation && <p className="text-sm text-muted-foreground mt-1">{item.mitigation}</p>}
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-risk-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function CallVolumeTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ year: "", callType: "", count: "", trend: "", notes: "" });

  const { data: items = [] } = useQuery<CallVolumeData[]>({
    queryKey: ["/api/soc-reports", reportId, "call-volume"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/call-volume`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/call-volume`, {
      ...form,
      year: parseInt(form.year),
      count: form.count ? parseInt(form.count) : null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "call-volume"] });
      setOpen(false);
      setForm({ year: "", callType: "", count: "", trend: "", notes: "" });
      toast({ title: "Call volume data added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/call-volume/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "call-volume"] });
      toast({ title: "Entry deleted" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Phone className="w-5 h-5" />Call Volume
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-call-volume"><Plus className="w-3.5 h-3.5 mr-1" />Add Data</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Call Volume Data</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Year *" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} data-testid="input-cv-year" />
                <Input type="number" placeholder="Count" value={form.count} onChange={e => setForm({ ...form, count: e.target.value })} data-testid="input-cv-count" />
              </div>
              <Input placeholder="Call Type (e.g., EMS, Fire, Other)" value={form.callType} onChange={e => setForm({ ...form, callType: e.target.value })} data-testid="input-cv-type" />
              <Input placeholder="Trend (e.g., +5% YoY)" value={form.trend} onChange={e => setForm({ ...form, trend: e.target.value })} data-testid="input-cv-trend" />
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-cv-notes" />
              <Button className="w-full" disabled={!form.year || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-call-volume">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No call volume data yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-cv-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.year}</span>
                      {item.callType && <Badge variant="secondary" className="text-xs">{item.callType}</Badge>}
                      {item.count != null && <span className="text-sm">{item.count.toLocaleString()} calls</span>}
                    </div>
                    {item.trend && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" />{item.trend}</p>}
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-cv-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DeploymentTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ zone: "", benchmark: "", actual: "", compliancePercent: "", notes: "" });

  const { data: items = [] } = useQuery<DeploymentAnalysis[]>({
    queryKey: ["/api/soc-reports", reportId, "deployment"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/deployment`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/deployment`, {
      ...form,
      compliancePercent: form.compliancePercent || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "deployment"] });
      setOpen(false);
      setForm({ zone: "", benchmark: "", actual: "", compliancePercent: "", notes: "" });
      toast({ title: "Deployment analysis added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/deployment/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "deployment"] });
      toast({ title: "Entry deleted" });
    },
  });

  function getComplianceColor(pct: string | null) {
    if (!pct) return "";
    const n = parseFloat(pct);
    if (n >= 90) return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    if (n >= 70) return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    return "bg-red-500/10 text-red-700 dark:text-red-400";
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <MapPin className="w-5 h-5" />Deployment Analysis
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-deployment"><Plus className="w-3.5 h-3.5 mr-1" />Add Zone</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Deployment Analysis</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Zone *" value={form.zone} onChange={e => setForm({ ...form, zone: e.target.value })} data-testid="input-deploy-zone" />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Benchmark (e.g., 4:00)" value={form.benchmark} onChange={e => setForm({ ...form, benchmark: e.target.value })} data-testid="input-deploy-benchmark" />
                <Input placeholder="Actual (e.g., 4:32)" value={form.actual} onChange={e => setForm({ ...form, actual: e.target.value })} data-testid="input-deploy-actual" />
              </div>
              <Input type="number" step="0.01" placeholder="Compliance %" value={form.compliancePercent} onChange={e => setForm({ ...form, compliancePercent: e.target.value })} data-testid="input-deploy-compliance" />
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-deploy-notes" />
              <Button className="w-full" disabled={!form.zone.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-deployment">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No deployment analysis data yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-deploy-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.zone}</span>
                      {item.compliancePercent && (
                        <Badge variant="secondary" className={`text-xs ${getComplianceColor(item.compliancePercent)}`}>
                          {item.compliancePercent}%
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.benchmark && <span>Benchmark: {item.benchmark}</span>}
                      {item.actual && <span>Actual: {item.actual}</span>}
                    </div>
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-deploy-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StaffingTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", headcount: "", annualCost: "", isBaseline: false, notes: "" });

  const { data: items = [] } = useQuery<StaffingScenario[]>({
    queryKey: ["/api/soc-reports", reportId, "staffing"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/staffing`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/staffing`, {
      ...form,
      headcount: form.headcount ? parseInt(form.headcount) : null,
      annualCost: form.annualCost || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "staffing"] });
      setOpen(false);
      setForm({ name: "", description: "", headcount: "", annualCost: "", isBaseline: false, notes: "" });
      toast({ title: "Staffing scenario added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/staffing/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "staffing"] });
      toast({ title: "Scenario deleted" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Users className="w-5 h-5" />Staffing Scenarios
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-staffing"><Plus className="w-3.5 h-3.5 mr-1" />Add Scenario</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Staffing Scenario</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Scenario Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} data-testid="input-staff-name" />
              <Textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} data-testid="input-staff-description" />
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Headcount" value={form.headcount} onChange={e => setForm({ ...form, headcount: e.target.value })} data-testid="input-staff-headcount" />
                <Input type="number" step="0.01" placeholder="Annual Cost" value={form.annualCost} onChange={e => setForm({ ...form, annualCost: e.target.value })} data-testid="input-staff-cost" />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isBaseline} onChange={e => setForm({ ...form, isBaseline: e.target.checked })} data-testid="input-staff-baseline" />
                Baseline Scenario
              </label>
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-staff-notes" />
              <Button className="w-full" disabled={!form.name.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-staffing">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No staffing scenarios yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-staff-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.name}</span>
                      {item.isBaseline && <Badge variant="secondary" className="text-xs">Baseline</Badge>}
                    </div>
                    {item.description && <p className="text-sm text-muted-foreground mt-1">{item.description}</p>}
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.headcount != null && <span>Headcount: {item.headcount}</span>}
                      {item.annualCost && <span>Annual Cost: {formatCurrency(item.annualCost)}</span>}
                    </div>
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-staff-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ApparatusTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "", unitId: "", year: "", condition: "good", replacementCost: "", replacementYear: "", notes: "" });

  const { data: items = [] } = useQuery<ApparatusInventory[]>({
    queryKey: ["/api/soc-reports", reportId, "apparatus"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/apparatus`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/apparatus`, {
      ...form,
      year: form.year ? parseInt(form.year) : null,
      replacementCost: form.replacementCost || null,
      replacementYear: form.replacementYear ? parseInt(form.replacementYear) : null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "apparatus"] });
      setOpen(false);
      setForm({ type: "", unitId: "", year: "", condition: "good", replacementCost: "", replacementYear: "", notes: "" });
      toast({ title: "Apparatus added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/apparatus/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "apparatus"] });
      toast({ title: "Apparatus deleted" });
    },
  });

  function getConditionColor(c: string | null) {
    switch (c) {
      case "excellent": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
      case "good": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
      case "fair": return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
      case "poor": return "bg-red-500/10 text-red-700 dark:text-red-400";
      default: return "";
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Truck className="w-5 h-5" />Apparatus Inventory
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-apparatus"><Plus className="w-3.5 h-3.5 mr-1" />Add Apparatus</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Apparatus</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Type * (e.g., Engine, Ladder)" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} data-testid="input-app-type" />
              <Input placeholder="Unit ID" value={form.unitId} onChange={e => setForm({ ...form, unitId: e.target.value })} data-testid="input-app-unit" />
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Year" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} data-testid="input-app-year" />
                <Select value={form.condition} onValueChange={v => setForm({ ...form, condition: v })}>
                  <SelectTrigger data-testid="select-app-condition"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="excellent">Excellent</SelectItem>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                    <SelectItem value="poor">Poor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" step="0.01" placeholder="Replacement Cost" value={form.replacementCost} onChange={e => setForm({ ...form, replacementCost: e.target.value })} data-testid="input-app-replacement-cost" />
                <Input type="number" placeholder="Replacement Year" value={form.replacementYear} onChange={e => setForm({ ...form, replacementYear: e.target.value })} data-testid="input-app-replacement-year" />
              </div>
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-app-notes" />
              <Button className="w-full" disabled={!form.type.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-apparatus">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No apparatus in inventory yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-app-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.type}</span>
                      {item.unitId && <Badge variant="outline" className="text-xs">{item.unitId}</Badge>}
                      {item.condition && <Badge variant="secondary" className={`text-xs ${getConditionColor(item.condition)}`}>{item.condition}</Badge>}
                      {item.year && <span className="text-xs text-muted-foreground">{item.year}</span>}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.replacementCost && <span>Replacement: {formatCurrency(item.replacementCost)}</span>}
                      {item.replacementYear && <span>Due: {item.replacementYear}</span>}
                    </div>
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-app-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StationsTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", coverageArea: "", responseTimeAvg: "", notes: "" });

  const { data: items = [] } = useQuery<StationAnalysis[]>({
    queryKey: ["/api/soc-reports", reportId, "stations"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/stations`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/stations`, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "stations"] });
      setOpen(false);
      setForm({ name: "", address: "", coverageArea: "", responseTimeAvg: "", notes: "" });
      toast({ title: "Station added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/stations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "stations"] });
      toast({ title: "Station deleted" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Building2 className="w-5 h-5" />Station Analysis
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-station"><Plus className="w-3.5 h-3.5 mr-1" />Add Station</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Station</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Station Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} data-testid="input-station-name" />
              <Input placeholder="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} data-testid="input-station-address" />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Coverage Area" value={form.coverageArea} onChange={e => setForm({ ...form, coverageArea: e.target.value })} data-testid="input-station-coverage" />
                <Input placeholder="Avg Response Time" value={form.responseTimeAvg} onChange={e => setForm({ ...form, responseTimeAvg: e.target.value })} data-testid="input-station-response" />
              </div>
              <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} data-testid="input-station-notes" />
              <Button className="w-full" disabled={!form.name.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-station">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No stations added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-station-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.name}</span>
                    </div>
                    {item.address && <p className="text-sm text-muted-foreground mt-1">{item.address}</p>}
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.coverageArea && <span>Coverage: {item.coverageArea}</span>}
                      {item.responseTimeAvg && <span>Avg Response: {item.responseTimeAvg}</span>}
                    </div>
                    {item.notes && <p className="text-xs text-muted-foreground mt-0.5">{item.notes}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-station-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ComplianceTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ standard: "", requirement: "", current: "", gap: "", recommendation: "" });

  const { data: items = [] } = useQuery<ComplianceBenchmark[]>({
    queryKey: ["/api/soc-reports", reportId, "compliance"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/compliance`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/compliance`, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "compliance"] });
      setOpen(false);
      setForm({ standard: "", requirement: "", current: "", gap: "", recommendation: "" });
      toast({ title: "Compliance benchmark added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/compliance/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "compliance"] });
      toast({ title: "Benchmark deleted" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Shield className="w-5 h-5" />Compliance Benchmarks
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-compliance"><Plus className="w-3.5 h-3.5 mr-1" />Add Benchmark</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Compliance Benchmark</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Standard * (e.g., NFPA 1710)" value={form.standard} onChange={e => setForm({ ...form, standard: e.target.value })} data-testid="input-comp-standard" />
              <Textarea placeholder="Requirement" value={form.requirement} onChange={e => setForm({ ...form, requirement: e.target.value })} data-testid="input-comp-requirement" />
              <Input placeholder="Current Status" value={form.current} onChange={e => setForm({ ...form, current: e.target.value })} data-testid="input-comp-current" />
              <Input placeholder="Gap" value={form.gap} onChange={e => setForm({ ...form, gap: e.target.value })} data-testid="input-comp-gap" />
              <Textarea placeholder="Recommendation" value={form.recommendation} onChange={e => setForm({ ...form, recommendation: e.target.value })} data-testid="input-comp-recommendation" />
              <Button className="w-full" disabled={!form.standard.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-compliance">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No compliance benchmarks yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`card-comp-${item.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.standard}</span>
                    </div>
                    {item.requirement && <p className="text-sm text-muted-foreground mt-1">{item.requirement}</p>}
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                      {item.current && <span>Current: {item.current}</span>}
                      {item.gap && <span className="text-amber-600 dark:text-amber-400">Gap: {item.gap}</span>}
                    </div>
                    {item.recommendation && <p className="text-xs text-muted-foreground mt-1">{item.recommendation}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-comp-${item.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionsTab({ reportId }: { reportId: number }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sectionType: "", title: "", content: "", sortOrder: "0" });

  const { data: items = [] } = useQuery<SocSection[]>({
    queryKey: ["/api/soc-reports", reportId, "sections"],
    queryFn: async () => {
      const res = await fetch(`/api/soc-reports/${reportId}/sections`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/soc-reports/${reportId}/sections`, {
      ...form,
      sortOrder: parseInt(form.sortOrder) || 0,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "sections"] });
      setOpen(false);
      setForm({ sectionType: "", title: "", content: "", sortOrder: "0" });
      toast({ title: "Section added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/soc-sections/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "sections"] });
      toast({ title: "Section updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/soc-sections/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/soc-reports", reportId, "sections"] });
      toast({ title: "Section deleted" });
    },
  });

  const sorted = [...items].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="w-5 h-5" />Document Sections
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-section"><Plus className="w-3.5 h-3.5 mr-1" />Add Section</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Add Document Section</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Section Type (e.g., executive_summary)" value={form.sectionType} onChange={e => setForm({ ...form, sectionType: e.target.value })} data-testid="input-sec-type" />
              <Input placeholder="Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} data-testid="input-sec-title" />
              <Textarea placeholder="Content" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} className="min-h-[120px]" data-testid="input-sec-content" />
              <Input type="number" placeholder="Sort Order" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} data-testid="input-sec-order" />
              <Button className="w-full" disabled={!form.title.trim() || createMutation.isPending} onClick={() => createMutation.mutate()} data-testid="button-save-section">Save</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No document sections yet.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map(item => (
            <SectionCard key={item.id} section={item} onUpdate={(data) => updateMutation.mutate({ id: item.id, data })} onDelete={() => deleteMutation.mutate(item.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function SectionCard({ section, onUpdate, onDelete }: { section: SocSection; onUpdate: (data: any) => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(section.content || "");

  return (
    <Card data-testid={`card-sec-${section.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <GripVertical className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium text-sm">{section.title}</span>
              {section.sectionType && <Badge variant="outline" className="text-xs">{section.sectionType}</Badge>}
              <Badge variant="secondary" className="text-xs">#{section.sortOrder}</Badge>
            </div>
            {editing ? (
              <div className="mt-2 space-y-2">
                <Textarea
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  className="min-h-[100px]"
                  data-testid={`input-sec-edit-${section.id}`}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => { onUpdate({ content }); setEditing(false); }} data-testid={`button-sec-save-${section.id}`}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setContent(section.content || ""); setEditing(false); }}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div>
                {section.content ? (
                  <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap line-clamp-4">{section.content}</p>
                ) : (
                  <p className="text-sm text-muted-foreground mt-2 italic">No content yet</p>
                )}
                <Button size="sm" variant="ghost" className="mt-1" onClick={() => setEditing(true)} data-testid={`button-sec-edit-${section.id}`}>Edit Content</Button>
              </div>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onDelete} data-testid={`button-delete-sec-${section.id}`}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SocReportPage() {
  const [, params] = useRoute("/soc-report/:projectId");
  const projectId = Number(params?.projectId);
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

  const { data: report, isLoading: reportLoading } = useSocReport(projectId);

  const createMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/soc-report`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "soc-report"] });
      toast({ title: "SOC Report created" });
    },
  });

  if (projectLoading || reportLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96" />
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

  if (!report) {
    return (
      <div className="p-6 space-y-6">
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to {project.name}
        </Link>
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <Shield className="w-12 h-12 mx-auto text-muted-foreground" />
            <h2 className="text-xl font-semibold">Standards of Cover Report</h2>
            <p className="text-muted-foreground">No SOC report exists for this project yet.</p>
            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending} data-testid="button-create-soc">
              <Plus className="w-4 h-4 mr-2" />Create SOC Report
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to {project.name}
        </Link>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-soc-title">{report.title || "Standards of Cover"}</h1>
          <Badge variant="secondary" className="text-xs">{report.status}</Badge>
          <Badge variant="outline" className="text-xs">v{report.version}</Badge>
        </div>
      </div>

      <Tabs defaultValue="community" className="w-full">
        <TabsList className="flex flex-wrap h-auto gap-1" data-testid="tabs-soc">
          <TabsTrigger value="community" data-testid="tab-community">Community</TabsTrigger>
          <TabsTrigger value="risk" data-testid="tab-risk">Risk</TabsTrigger>
          <TabsTrigger value="callvolume" data-testid="tab-callvolume">Call Volume</TabsTrigger>
          <TabsTrigger value="deployment" data-testid="tab-deployment">Deployment</TabsTrigger>
          <TabsTrigger value="staffing" data-testid="tab-staffing">Staffing</TabsTrigger>
          <TabsTrigger value="apparatus" data-testid="tab-apparatus">Apparatus</TabsTrigger>
          <TabsTrigger value="stations" data-testid="tab-stations">Stations</TabsTrigger>
          <TabsTrigger value="compliance" data-testid="tab-compliance">Compliance</TabsTrigger>
          <TabsTrigger value="sections" data-testid="tab-sections">Sections</TabsTrigger>
        </TabsList>

        <TabsContent value="community" className="mt-4">
          <CommunityProfileTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="risk" className="mt-4">
          <RiskAssessmentTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="callvolume" className="mt-4">
          <CallVolumeTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="deployment" className="mt-4">
          <DeploymentTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="staffing" className="mt-4">
          <StaffingTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="apparatus" className="mt-4">
          <ApparatusTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="stations" className="mt-4">
          <StationsTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="compliance" className="mt-4">
          <ComplianceTab reportId={report.id} />
        </TabsContent>
        <TabsContent value="sections" className="mt-4">
          <SectionsTab reportId={report.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}