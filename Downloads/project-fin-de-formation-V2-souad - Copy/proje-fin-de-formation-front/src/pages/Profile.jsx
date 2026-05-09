import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { UserCircle, Mail, Shield, Calendar } from "lucide-react";

function formatRole(role) {
  if (role === "admin") return "Administrateur";
  if (role === "journaliste") return "Journaliste";
  return role ? role : "Non défini";
}

function formatLastLogin(rawUser) {
  const value = rawUser?.last_login ?? rawUser?.lastLogin ?? rawUser?.last_connection ?? rawUser?.lastConnection ?? rawUser?.updated_at ?? rawUser?.updatedAt;

  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date).replace(",", " —");
}

export default function ProfilePage() {
    const { user } = useAuth();
    const displayName = user?.name ?? "Utilisateur";
    const displayEmail = user?.email ?? "—";
    const displayRole = formatRole(user?.role);
    const displayLastLogin = formatLastLogin(user?.raw);

    return (<AppLayout>
      <div className="w-full space-y-6">
        <h1 className="text-2xl font-heading font-bold">Mon profil</h1>

        <div className="bg-card rounded-lg shadow-card border border-border p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full gradient-accent flex items-center justify-center">
              <UserCircle className="w-8 h-8 text-accent-foreground"/>
            </div>
            <div>
              <h2 className="text-lg font-heading font-bold">{displayName}</h2>
              <p className="text-sm text-muted-foreground">{displayRole}</p>
            </div>
          </div>

          <div className="space-y-4">
            {[
            { icon: Mail, label: "Email", value: displayEmail },
            { icon: Shield, label: "Rôle", value: displayRole },
            { icon: Calendar, label: "Dernière connexion", value: displayLastLogin },
        ].map(item => (<div key={item.label} className="flex items-center gap-3 py-3 border-b border-border last:border-0">
                <item.icon className="w-4 h-4 text-muted-foreground"/>
                <span className="text-sm text-muted-foreground w-40">{item.label}</span>
                <span className="text-sm font-medium">{item.value}</span>
              </div>))}
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-card border border-border p-6">
          <h3 className="font-heading font-bold mb-3">Préférences de veille</h3>
          <div className="flex flex-wrap gap-2">
            {["Football", "Tennis", "Basketball"].map(s => (<span key={s} className="bg-accent/10 text-accent px-3 py-1.5 rounded-full text-xs font-semibold">{s}</span>))}
          </div>
        </div>
      </div>
    </AppLayout>);
}
