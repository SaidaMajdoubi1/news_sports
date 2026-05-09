import { useState } from "react";
import { LogIn, Eye, EyeOff, Shield, PenTool } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getMe, login as loginAxios } from "@/services/authApiAxios";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/ISIC.png";
import bgImage from "@/assets/photo-login.png";

export default function LoginPage() {
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginAxios({ email, password, remember_me: rememberMe === true });
      const currentUser = await getMe();
      setUser(currentUser);
      navigate("/dashboard");
    }
    catch (error) {
      toast({
        title: "Echec de connexion",
        description: error?.response?.data?.detail || error?.message || "Identifiants invalides.",
        variant: "destructive",
      });
    }
    finally {
      setLoading(false);
    }
  };
  return (<div className="min-h-screen flex items-center justify-center p-6 bg-cover bg-center bg-no-repeat relative" style={{ backgroundImage: `url(${bgImage})` }}>
    {/* Overlay to darken background for better readability */}
    <div className="absolute inset-0 bg-black/50" />

    <div className="max-w-md w-full relative z-10">
      <div className="bg-black/20 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/10 p-10">
        <div className="text-center mb-10">
          <img src={logo} alt="SportPulse AI Logo" className="w-44 h-44 mx-auto mb-4 object-contain" />
          <h1 className="text-xl font-heading font-bold text-white">Connexion</h1>
          <p className="text-sm text-white/60">Accédez à votre espace de veille</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block text-white/90">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="votre@email.com" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-accent/50" required />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block text-white/90">Mot de passe</label>
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-white/30 pr-10 focus:outline-none focus:ring-2 focus:ring-accent/50" required />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-white/60 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-white/5 text-accent focus:ring-accent/50"
            />
            Se souvenir de moi
          </label>
          <button type="submit" disabled={loading} className="w-full gradient-accent text-accent-foreground py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60">
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>


      </div>
    </div>
  </div>);
}
