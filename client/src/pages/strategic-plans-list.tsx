import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Target } from "lucide-react";
import type { StrategicPlan, Project, Client } from "@shared/schema";

export default function StrategicPlansList() {
  const [, setLocation] = useLocation();
  const { data: plans = [], isLoading } = useQuery<StrategicPlan[]>({
    queryKey: ["/api/strategic-plans"],
  });
  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const projectMap = Object.fromEntries(projects.map(p => [p.id, p]));
  const clientMap = Object.fromEntries(clients.map(c => [c.id, c]));

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Target className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="text-page-title">Strategic Plans</h1>
      </div>

      {plans.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Target className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No strategic plans have been created yet.</p>
            <p className="text-sm mt-1">Create one from a project detail page.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {plans.map(plan => {
            const project = projectMap[plan.projectId];
            const client = clientMap[plan.clientId];
            return (
              <Card
                key={plan.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setLocation(`/strategic-plan/${plan.projectId}`)}
                data-testid={`card-strategic-plan-${plan.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{plan.title || "Untitled Plan"}</CardTitle>
                    <Badge variant={plan.status === "active" ? "default" : "secondary"} data-testid={`badge-status-${plan.id}`}>
                      {plan.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    {client && <span>Client: {client.name}</span>}
                    {project && <span>Project: {project.name}</span>}
                    {plan.createdAt && <span>Created: {new Date(plan.createdAt).toLocaleDateString()}</span>}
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
