import { Home, LogIn, UserPlus, LayoutDashboard, Newspaper, Archive, Search, UserCircle, Database, Users, Clock, FileText, BarChart3, Zap } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, useSidebar, } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
const mainNav = [
  { title: "Accueil", url: "/", icon: Home, roles: ["admin", "journaliste"] },
  { title: "Tableau de bord", url: "/dashboard", icon: LayoutDashboard, roles: ["admin", "journaliste"] },
  { title: "Revue de presse", url: "/revue", icon: Newspaper, roles: ["admin", "journaliste"] },
  { title: "Archives", url: "/archives", icon: Archive, roles: ["admin", "journaliste"] },
  { title: "Recherche", url: "/search", icon: Search, roles: ["admin", "journaliste"] },
  { title: "Statistiques", url: "/stats", icon: BarChart3, roles: ["admin", "journaliste"] },
];
const adminNav = [
  { title: "Sources", url: "/admin/sources", icon: Database, roles: ["admin"] },
  { title: "Utilisateurs", url: "/admin/users", icon: Users, roles: ["admin"] },

];
const userNav = [
  { title: "Profil", url: "/profile", icon: UserCircle, roles: ["admin", "journaliste"] },
];
export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { user } = useAuth();
  const isActive = (path) => location.pathname === path;
  const currentRole = user?.role ?? "journaliste";
  const filterByRole = (items) => items.filter((item) => !item.roles || item.roles.includes(currentRole));
  const renderGroup = (label, items) => {
    const visibleItems = filterByRole(items);

    if (visibleItems.length === 0) {
      return null;
    }

    return (<SidebarGroup>
      {!collapsed && <SidebarGroupLabel className="px-3 text-[10px] uppercase tracking-[0.24em] text-white/40 font-semibold">{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu className="gap-2">
          {visibleItems.map((item) => (<SidebarMenuItem key={item.url}>
            <SidebarMenuButton asChild>
              <NavLink to={item.url} end={item.url === "/"} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white" activeClassName="bg-white/10 text-[#ff7a1a] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <item.icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{item.title}</span>}
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>);
  };
  return (<Sidebar collapsible="icon" className="border-r border-white/10 bg-[#0b1730] text-white">
    <SidebarHeader className="px-4 py-5">
      <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff6a1b] text-white shadow-[0_8px_24px_rgba(255,106,27,0.35)]">
          <Zap className="h-5 w-5" />
        </div>
        {!collapsed && (<div className="leading-tight">
          <h1 className="text-[18px] font-bold text-white">SportVeille</h1>
          <p className="text-[12px] text-white/40">{currentRole === "admin" ? "Admin" : "Journaliste"}</p>
        </div>)}
      </div>
    </SidebarHeader>
    <SidebarContent className="px-3 pb-5">
      {renderGroup("Navigation", mainNav)}
      {currentRole === "admin" && renderGroup("Administration", adminNav)}
      {renderGroup("Compte", userNav)}
    </SidebarContent>
  </Sidebar>);
}
