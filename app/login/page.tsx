"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Lock, AlertCircle, ArrowLeft } from "lucide-react";
import { loginAdminAsync } from "@/lib/auth/adminAuth";

interface LoginPageProps {
  onLoginSuccess?: () => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await loginAdminAsync(email, password);
      
      if (result.success) {
        if (onLoginSuccess) {
          onLoginSuccess();
        }
        router.push("/admin");
      } else {
        setError(result.error || "Authentication failed. Please check credentials.");
      }
    } catch (_err) {
      setError("An error occurred communicating with authentication service.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-black flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#121212] border border-white/10 p-8 shadow-2xl relative">
        <div className="flex justify-between items-center mb-6">
          <Link 
            href="/" 
            className="text-xs text-gray-400 hover:text-brand-gold transition-colors flex items-center gap-1.5 uppercase tracking-widest font-mono"
          >
            <ArrowLeft size={14} /> Boutique Store
          </Link>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-2 py-0.5 border border-emerald-500/20 rounded">
            Restricted System
          </span>
        </div>

        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-brand-gold/10 border border-brand-gold/30 text-brand-gold rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={24} />
          </div>
          <h1 className="font-serif text-2xl text-white tracking-widest uppercase">Admin Portal</h1>
          <p className="text-xs text-gray-500 uppercase tracking-widest mt-2">Amour Essence Management</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-900/50 flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle size={16} className="flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@amouressence.com"
              className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-brand-gold outline-none text-sm transition-colors font-mono" 
              required 
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-gray-400 mb-2">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-white/5 border border-white/10 p-3 text-white focus:border-brand-gold outline-none text-sm transition-colors" 
              required 
            />
          </div>

          <div className="pt-1">
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-brand-gold text-brand-black py-4 uppercase text-xs tracking-widest font-semibold hover:bg-brand-gold-light transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-lg shadow-brand-gold/10"
            >
              <Lock size={16} /> {isLoading ? "Verifying..." : "Access Command Center"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
