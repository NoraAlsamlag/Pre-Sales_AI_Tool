import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ClipboardList,
  Network,
  Calculator,
  FileText,
  BookOpen,
} from "lucide-react";
import sccLogo from "@/assets/sccc-logo.png";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const items = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Client Assessment", url: "/assessment", icon: ClipboardList },
  { title: "Architecture Generator", url: "/architecture", icon: Network },
  { title: "Cost Estimator", url: "/cost", icon: Calculator },
  { title: "Proposal Generator", url: "/proposal", icon: FileText },
  { title: "Knowledge Library", url: "/knowledge", icon: BookOpen },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white p-1 shadow-glow">
            <img src={sccLogo} alt="SCCC by STC" className="h-full w-full object-contain" />
          </div>
          {!collapsed && (
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold text-sidebar-foreground">SCCC by STC</span>
              <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/60">
                Presales Intelligence
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50">Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const active = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      className={
                        active
                          ? "bg-sidebar-accent text-sidebar-primary font-medium border-l-2 border-sidebar-primary rounded-l-none"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                      }
                    >
                      <Link to={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="px-2 py-2 text-[10px] text-sidebar-foreground/60 space-y-1">
          {!collapsed ? (
            <>
              <div>v1.0 · Alibaba Cloud</div>
              <div className="leading-snug">Access: Standalone link — Portal integration planned for Phase 2.</div>
            </>
          ) : (
            <div>v1.0</div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
