import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { AuthProvider, RequireRole, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/Dashboard";
import Revue from "./pages/Revue";
import Archives from "./pages/Archives";
import SearchPage from "./pages/SearchPage";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Stats from "./pages/Stats";
import AdminSources from "./pages/admin/Sources";
import AdminUsers from "./pages/admin/Users";
import AdminScheduler from "./pages/admin/Scheduler";
import AdminLogs from "./pages/admin/Logs";

const queryClient = new QueryClient();

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Index /> : <Navigate to="/login" replace />;
};

const AppContent = () => {
  useEffect(() => {
    // Initialiser le thème au démarrage
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches);
    
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* Routes Publiques */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Routes Protégées (Journaliste & Admin) */}
        <Route path="/" element={<RootRedirect />} />
        
        <Route path="/dashboard" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><Dashboard /></RequireRole>
        } />
        
        <Route path="/revue" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><Revue /></RequireRole>
        } />
        
        <Route path="/archives" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><Archives /></RequireRole>
        } />
        
        <Route path="/search" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><SearchPage /></RequireRole>
        } />
        
        <Route path="/profile" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><Profile /></RequireRole>
        } />
        
        <Route path="/stats" element={
          <RequireRole allowedRoles={["admin", "journaliste"]}><Stats /></RequireRole>
        } />

        {/* Routes Administration (Admin uniquement) */}
        <Route path="/admin/sources" element={<RequireRole allowedRoles={["admin"]}><AdminSources /></RequireRole>} />
        <Route path="/admin/users" element={<RequireRole allowedRoles={["admin"]}><AdminUsers /></RequireRole>} />
        <Route path="/admin/scheduler" element={<RequireRole allowedRoles={["admin"]}><AdminScheduler /></RequireRole>} />
        <Route path="/admin/logs" element={<RequireRole allowedRoles={["admin"]}><AdminLogs /></RequireRole>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <AppContent />
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
