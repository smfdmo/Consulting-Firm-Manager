import { useState, useEffect, useCallback } from "react";
import { useLocation, Link } from "wouter";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  FolderKanban,
  ListTodo,
  Clock,
  Receipt,
  FileText,
  CreditCard,
  Building2,
  FileInput,
  CalendarCheck,
  Moon,
  Sun,
  LogOut,
  Eye,
  Target,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useViewAs } from "@/App";
import type { Associate, Client } from "@shared/schema";
import spsLogo from "@assets/fulllogo_transparent_nobuffer_copy_1772211201266.png";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

function getNextSunrise(): Date {
  const now = new Date();
  const sunrise = new Date(now);
  sunrise.setHours(6, 30, 0, 0);
  if (now >= sunrise) {
    sunrise.setDate(sunrise.getDate() + 1);
  }
  return sunrise;
}

function useDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    const stored = localStorage.getItem("darkUntilSunrise");
    if (stored) {
      const sunriseTime = new Date(stored).getTime();
      if (Date.now() < sunriseTime) {
        return true;
      }
      localStorage.removeItem("darkUntilSunrise");
    }
    return false;
  });

  const checkSunrise = useCallback(() => {
    const stored = localStorage.getItem("darkUntilSunrise");
    if (stored) {
      const sunriseTime = new Date(stored).getTime();
      if (Date.now() >= sunriseTime) {
        localStorage.removeItem("darkUntilSunrise");
        setIsDark(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  useEffect(() => {
    const interval = setInterval(checkSunrise, 60000);
    return () => clearInterval(interval);
  }, [checkSunrise]);

  function toggle() {
    if (isDark) {
      localStorage.removeItem("darkUntilSunrise");
      setIsDark(false);
    } else {
      const sunrise = getNextSunrise();
      localStorage.setItem("darkUntilSunrise", sunrise.toISOString());
      setIsDark(true);
    }
  }

  return { isDark, toggle };
}

const mainItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Today", url: "/today", icon: CalendarCheck },
  { title: "Clients", url: "/clients", icon: Users },
  { title: "Associates", url: "/associates", icon: UserCheck },
  { title: "Projects", url: "/projects", icon: FolderKanban },
  { title: "Tasks", url: "/tasks", icon: ListTodo },
];

const trackingItems = [
  { title: "Time Tracking", url: "/time", icon: Clock },
  { title: "Expenses", url: "/expenses", icon: Receipt },
];

const planningItems = [
  { title: "Strategic Plans", url: "/strategic-plans", icon: Target },
  { title: "Standards of Cover", url: "/soc-reports", icon: Shield },
];

const billingItems = [
  { title: "Invoices", url: "/invoices", icon: FileText },
  { title: "Associate Invoices", url: "/associate-invoices", icon: FileInput },
  { title: "Payments", url: "/payments", icon: CreditCard },
];

function ViewAsSelector() {
  const { setViewAsAssociateId, setViewAsClientId } = useViewAs();
  const { data: associates = [] } = useQuery<Associate[]>({
    queryKey: ["/api/associates"],
  });
  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Eye className="w-3 h-3" />View As
      </label>
      <Select
        onValueChange={(val) => setViewAsAssociateId(Number(val))}
      >
        <SelectTrigger className="h-8 text-xs" data-testid="select-view-as">
          <SelectValue placeholder="Associate portal..." />
        </SelectTrigger>
        <SelectContent>
          {associates.map((a) => (
            <SelectItem key={a.id} value={String(a.id)} data-testid={`view-as-${a.id}`}>
              {a.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        onValueChange={(val) => setViewAsClientId(Number(val))}
      >
        <SelectTrigger className="h-8 text-xs" data-testid="select-view-as-client">
          <SelectValue placeholder="Client portal..." />
        </SelectTrigger>
        <SelectContent>
          {clients.map((c) => (
            <SelectItem key={c.id} value={String(c.id)} data-testid={`view-as-client-${c.id}`}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const { isDark, toggle } = useDarkMode();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <img src={spsLogo} alt="SPS" className="h-16 object-contain" data-testid="img-sidebar-logo" />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    data-active={location === item.url || (item.url !== "/" && location.startsWith(item.url))}
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase()}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Tracking</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {trackingItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    data-active={location.startsWith(item.url)}
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(" ", "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Planning</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {planningItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    data-active={location.startsWith(item.url)}
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(/ /g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Billing</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {billingItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    data-active={location.startsWith(item.url)}
                  >
                    <Link href={item.url} data-testid={`link-${item.title.toLowerCase()}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-3">
        <ViewAsSelector />
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 h-8 text-xs"
          onClick={toggle}
          data-testid="button-dark-mode"
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" />
              <span>Dark until sunrise</span>
            </>
          )}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 h-8 text-xs text-muted-foreground hover:text-foreground"
          onClick={async () => {
            await apiRequest("POST", "/api/auth/logout");
            queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
          }}
          data-testid="button-admin-logout"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Building2 className="w-3.5 h-3.5" />
          <span>SPS LLC + MJPSA</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
