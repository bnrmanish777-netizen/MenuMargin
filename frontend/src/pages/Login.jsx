import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Utensils,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      setSubmitting(true);
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    try {
      setSubmitting(true);
      await login(demoEmail, demoPassword);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Quick login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F3ED] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Banner */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-[#314C3B] items-center justify-center shadow-xl shadow-[#314C3B]/20">
            <Utensils size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            MenuMargin
            <span className="w-2 h-2 rounded-full bg-[#6E8A68]" />
          </h1>
          <p className="text-xs text-[#788278]">
            Restaurant cost control &amp; menu performance
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl bg-white border border-[#E4E1D7] shadow-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E1D7]">
            <div>
              <h2 className="text-base font-bold text-white">Welcome back</h2>
              <p className="text-xs text-[#788278]">Sign in to your restaurant workspace</p>
            </div>
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#314C3B]/20 text-[#496B50] border border-[#496B50]/30">
              <ShieldCheck size={12} />
              JWT Auth
            </span>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#F8EEEB] border border-[#EBD4CE] text-[#A85D52] text-xs">
              <AlertCircle size={15} className="shrink-0 text-[#A85D52]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#526257] uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B9187]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@menumargin.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F7F6F1] border border-[#DEDCD2] text-xs text-white placeholder-[#9A9E93] focus:outline-none focus:border-[#496B50]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526257] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B9187]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F7F6F1] border border-[#DEDCD2] text-xs text-white placeholder-[#9A9E93] focus:outline-none focus:border-[#496B50]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#314C3B] hover:bg-[#263B2F] text-white text-xs font-bold shadow-lg shadow-[#314C3B]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Logins for Evaluation */}
          <div className="space-y-3 pt-4 border-t border-[#E4E1D7]">
            <span className="text-[11px] font-bold text-[#788278] uppercase tracking-wider block text-center">
              DEMO WORKSPACES
            </span>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@menumargin.com', 'Admin@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-[#EDF1E9] hover:bg-[#E8EEE4] border border-[#D8E2D3] text-center transition-all cursor-pointer"
              >
                <span className="text-base block">👑</span>
                <span className="text-[11px] font-bold text-[#496B50] block">Admin</span>
                <span className="text-[9px] text-[#788278] block">Full Access</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('manager@menumargin.com', 'Manager@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-[#F0F1EB] hover:bg-[#E9ECE4] border border-[#DCE1D7] text-center transition-all cursor-pointer"
              >
                <span className="text-base block">📊</span>
                <span className="text-[11px] font-bold text-[#64796B] block">Manager</span>
                <span className="text-[9px] text-[#788278] block">Recipes &amp; Sales</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('chef@menumargin.com', 'Chef@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-center transition-all cursor-pointer"
              >
                <span className="text-base block">👨‍🍳</span>
                <span className="text-[11px] font-bold text-emerald-300 block">Chef</span>
                <span className="text-[9px] text-[#788278] block">Formulations</span>
              </button>
            </div>
          </div>
        </div>

        {/* Product credit */}
        <div className="text-center text-xs text-[#8B9187]">
          Designed by <strong className="text-[#526257]">MANISH BNR</strong> (USN: 2102508599) · Backend Development CIA-II
        </div>
      </div>
    </div>
  );
}

