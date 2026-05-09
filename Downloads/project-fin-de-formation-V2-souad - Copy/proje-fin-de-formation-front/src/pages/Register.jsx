import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "@/services/authApiAxios";
import { toast } from "@/hooks/use-toast";
export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { emailSent } = await registerUser({ name, email, password });
      if (emailSent === true) {
        toast({
          title: "Email envoyé",
          description: "Votre compte est créé. Vérifiez votre boîte mail.",
        });
        navigate("/login");
        return;
      }
      if (emailSent === false) {
        toast({
          title: "Email non envoyé",
          description: "Le compte est créé, mais l'email n'a pas été envoyé.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Reponse backend invalide",
        description: "Champ email_sent manquant dans la reponse d'inscription.",
        variant: "destructive",
      });
    }
    catch (error) {
      toast({
        title: "Inscription echouee",
        description: error?.response?.data?.detail || error?.message || "Une erreur est survenue.",
        variant: "destructive",
      });
    }
    finally {
      setLoading(false);
    }
  };
    return (<div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="bg-card rounded-xl shadow-elevated border border-border p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center mx-auto mb-3">
              <UserPlus className="w-5 h-5 text-accent-foreground"/>
            </div>
            <h1 className="text-xl font-heading font-bold">Inscription</h1>
            <p className="text-sm text-muted-foreground">Créez votre compte SportVeille</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Nom complet</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Votre nom" className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50" required/>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="votre@email.com" className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50" required/>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Mot de passe</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50" required/>
            </div>
            <button type="submit" disabled={loading} className="w-full gradient-accent text-accent-foreground py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60">
              {loading ? "Creation..." : "Creer mon compte"}
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-4">
            Déjà un compte ? <Link to="/login" className="text-accent font-semibold hover:underline">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>);
}
