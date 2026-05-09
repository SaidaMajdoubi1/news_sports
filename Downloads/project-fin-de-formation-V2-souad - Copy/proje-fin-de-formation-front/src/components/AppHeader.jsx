import { SidebarTrigger } from "@/components/ui/sidebar";
import { Moon, Sun, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export function AppHeader({ actions = null }) {
  const [isDark, setIsDark] = useState(false);
  const { user, logout } = useAuth();

  // Charger le thème au montage
  useEffect(() => {
    const root = document.documentElement;
    const isDarkMode = root.classList.contains("dark");
    setIsDark(isDarkMode);
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  };

  return (
    <header className="h-14 flex items-center justify-between border-b border-border bg-card px-4 shrink-0">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="mr-2" />
        <span className="text-sm text-muted-foreground font-body font-medium">Agent IA de veille sportive</span>
      </div>

      <div className="flex items-center gap-3">
        {actions}
        
        <button
          onClick={toggleTheme}
          className="p-2 hover:bg-muted rounded-lg transition-colors"
          title="Toggle dark mode"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        <div className="flex items-center gap-2 text-sm text-foreground pl-3 border-l border-border">
          <span className="font-medium">{user?.email || user?.name || "Utilisateur"}</span>
          <Button type="button" variant="ghost" size="sm" onClick={logout} className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground">
            <LogOut className="w-4 h-4" />
            Deconnexion
          </Button>
        </div>
      </div>
    </header>
  );
}
