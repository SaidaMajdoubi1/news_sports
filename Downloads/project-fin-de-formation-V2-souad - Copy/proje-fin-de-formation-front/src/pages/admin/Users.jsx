// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Shield, CheckCircle2, XCircle, Upload, UserPlus, Mail, Trash2, Power, KeyRound } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { changeUserPassword, createUser, deleteUser, getUsers, importUsersExcel, normalizeRole, setUserActive } from "@/services/usersApi";

const roleColor = {
  admin: "bg-accent/15 text-accent",
  journaliste: "bg-sport-athletics/15 text-sport-athletics",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [openImport, setOpenImport] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const fileRef = useRef(null);

  // Form state
  const [form, setForm] = useState({ name: "", email: "", role: "journaliste" });

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const list = await getUsers();
      setUsers(list);
    } catch (error) {
      toast({
        title: "Erreur de chargement",
        description: error?.response?.data?.detail || error?.message || "Impossible de charger les utilisateurs.",
        variant: "destructive",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDeleteUser = async (user) => {
    const confirmed = window.confirm(`Supprimer l'utilisateur ${user.name} ?`);
    if (!confirmed) return;

    try {
      setActionLoadingId(`${user.id}-delete`);
      await deleteUser(user.id);
      await loadUsers();
      toast({ title: "Utilisateur supprimé", description: `${user.name} a été supprimé.` });
    } catch (error) {
      toast({
        title: "Suppression échouée",
        description: error?.response?.data?.detail || error?.message || "Impossible de supprimer l'utilisateur.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleUserActive = async (user) => {
    try {
      setActionLoadingId(`${user.id}-toggle`);
      const nextActive = !user.active;
      await setUserActive(user.id, nextActive);
      await loadUsers();
      toast({
        title: nextActive ? "Utilisateur activé" : "Utilisateur désactivé",
        description: `${user.name} a été ${nextActive ? "activé" : "désactivé"}.`,
      });
    } catch (error) {
      toast({
        title: "Mise à jour échouée",
        description: error?.response?.data?.detail || error?.message || "Impossible de modifier le statut.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleChangePassword = async (user) => {
    const newPassword = window.prompt(`Nouveau mot de passe pour ${user.name} :`);
    if (!newPassword) return;

    try {
      setActionLoadingId(`${user.id}-password`);
      await changeUserPassword(user.id, newPassword);
      toast({ title: "Mot de passe modifié", description: `Le mot de passe de ${user.name} a été mis à jour.` });
    } catch (error) {
      toast({
        title: "Modification échouée",
        description: error?.response?.data?.detail || error?.message || "Impossible de changer le mot de passe.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast({ title: "Champs requis", description: "Nom et email sont obligatoires.", variant: "destructive" });
      return;
    }
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: normalizeRole(form.role),
    };
    try {
      const result = await createUser(payload);
      await loadUsers();
      setOpenAdd(false);
      setForm({ name: "", email: "", role: "journaliste" });

      if (result?.emailSent === true) {
        toast({
          title: "Email envoyé",
          description: `Utilisateur ${payload.email} ajouté avec succès.`,
        });
      } else {
        toast({
          title: "Utilisateur créé",
          description: "Le compte a été créé, mais l'email de bienvenue n'a pas pu être envoyé (vérifiez votre configuration SMTP).",
        });
      }
    } catch (error) {
      const isConflict = error?.response?.status === 409;
      toast({
        title: isConflict ? "Utilisateur existant" : "Échec de création",
        description: isConflict 
          ? "Cet email ou nom d'utilisateur est déjà utilisé par un autre compte."
          : (error?.response?.data?.detail || error?.message || "Impossible d'ajouter l'utilisateur."),
        variant: "destructive",
      });
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const confirmImport = async () => {
    if (!selectedFile) {
      toast({ title: "Aucun fichier sélectionné", description: "Choisissez un fichier .xlsx avant de lancer l'import.", variant: "destructive" });
      return;
    }

    try {
      setIsImporting(true);
      const result = await importUsersExcel(selectedFile);

      await loadUsers();

      if (result.emailSent === true) {
        toast({
          title: "Email envoyé",
          description: result.importedCount
            ? `${result.importedCount} utilisateur(s) importé(s) avec email envoyé.`
            : "Import terminé et email envoyé.",
        });
      } else if (result.emailSent === false) {
        toast({
          title: "Import réussi",
          description: result.importedCount
            ? `${result.importedCount} utilisateur(s) importé(s). Note: Les emails n'ont pas pu être envoyés.`
            : "Import terminé, mais les emails n'ont pas été envoyés.",
        });
      } else {
        toast({
          title: "Import terminé",
          description: result.importedCount
            ? `${result.importedCount} utilisateur(s) importé(s).`
            : "Le fichier a été importé avec succès.",
        });
      }

      setSelectedFile(null);
      setOpenImport(false);
      if (fileRef.current) fileRef.current.value = "";
    } catch (error) {
      const isConflict = error?.response?.status === 409;
      toast({
        title: isConflict ? "Conflit d'importation" : "Échec de l'import",
        description: isConflict
          ? "Certains utilisateurs existent déjà ou le fichier contient des doublons."
          : (error?.response?.data?.detail || error?.message || "Fichier invalide ou import impossible."),
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <AppLayout>
      <div className="w-full space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-heading font-bold">Gestion des utilisateurs</h1>
          <div className="flex gap-2">
            <Dialog open={openImport} onOpenChange={setOpenImport}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Upload className="w-4 h-4" /> Importer Excel
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Importer des utilisateurs depuis Excel</DialogTitle>
                  <DialogDescription>
                    Sélectionnez un fichier Excel local et importez-le vers le backend. Rôles acceptés : admin et journaliste.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <Input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} />

                  {selectedFile && (
                    <p className="text-xs text-muted-foreground">Fichier sélectionné : {selectedFile.name}</p>
                  )}
                </div>

                <DialogFooter>
                  <Button variant="ghost" onClick={() => { setSelectedFile(null); setOpenImport(false); if (fileRef.current) fileRef.current.value = ""; }}>
                    Annuler
                  </Button>
                  <Button onClick={confirmImport} disabled={isImporting} className="gap-2">
                    <Mail className="w-4 h-4" /> {isImporting ? "Import en cours..." : "Importer"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={openAdd} onOpenChange={setOpenAdd}>
              <DialogTrigger asChild>
                <button className="gradient-accent text-accent-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2">
                  <UserPlus className="w-4 h-4" /> Ajouter un utilisateur
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nouvel utilisateur</DialogTitle>
                  <DialogDescription>
                    Un utilisateur réel sera créé en base, avec retour `email_sent` du backend.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nom complet</Label>
                    <Input id="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Rôle</Label>
                    <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                      <SelectTrigger id="role"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="journaliste">Journaliste</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => setOpenAdd(false)}>Annuler</Button>
                    <Button type="submit" className="gap-2"><Mail className="w-4 h-4" /> Créer</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="bg-card rounded-lg shadow-card border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-semibold">Nom</th>
                <th className="text-left px-4 py-3 font-semibold">Email</th>
                <th className="text-left px-4 py-3 font-semibold">Rôle</th>
                <th className="text-left px-4 py-3 font-semibold">Statut</th>
                <th className="text-right px-4 py-3 font-semibold">Dernière connexion</th>
                  <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers ? (
                <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Chargement des utilisateurs...</td>
                </tr>
              ) : users.map(u => (
                <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${roleColor[u.role]}`}>
                      <Shield className="w-3 h-3" />{u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.active ? (
                      <span className="flex items-center gap-1 text-importance-low"><CheckCircle2 className="w-3.5 h-3.5" />Actif</span>
                    ) : (
                      <span className="flex items-center gap-1 text-importance-high"><XCircle className="w-3.5 h-3.5" />Inactif</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">{u.lastLogin}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2 flex-wrap">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteUser(u)}
                        disabled={actionLoadingId === `${u.id}-delete`}
                        className="gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleUserActive(u)}
                        disabled={actionLoadingId === `${u.id}-toggle`}
                        className="gap-1.5"
                      >
                        <Power className="w-3.5 h-3.5" />
                        {u.active ? "Désactiver" : "Activer"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleChangePassword(u)}
                        disabled={actionLoadingId === `${u.id}-password`}
                        className="gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Changer mot de passe
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}