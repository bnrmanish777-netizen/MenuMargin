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
    <div className="min-h-screen bg-[#0B1020] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Banner */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] items-center justify-center shadow-xl shadow-[#8B5CF6]/20">
            <Utensils size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
            MenuMargin
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
          </h1>
          <p className="text-xs text-slate-400">
            Enterprise Restaurant Cost &amp; Gross Margin Planner
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl bg-[#151D30] border border-slate-800/80 shadow-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white">Sign In to Workspace</h2>
              <p className="text-xs text-slate-400">Authenticate with role-based access</p>
            </div>
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30">
              <ShieldCheck size={12} />
              JWT Auth
            </span>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              <AlertCircle size={15} className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@menumargin.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-bold shadow-lg shadow-[#8B5CF6]/20 transition-all cursor-pointer disabled:opacity-50"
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
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block text-center">
              Quick One-Click Demo Accounts
            </span>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@menumargin.com', 'Admin@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-center transition-all cursor-pointer"
              >
                <span className="text-base block">👑</span>
                <span className="text-[11px] font-bold text-purple-300 block">Admin</span>
                <span className="text-[9px] text-slate-400 block">Full Access</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('manager@menumargin.com', 'Manager@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-center transition-all cursor-pointer"
              >
                <span className="text-base block">📊</span>
                <span className="text-[11px] font-bold text-blue-300 block">Manager</span>
                <span className="text-[9px] text-slate-400 block">Recipes &amp; Sales</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('chef@menumargin.com', 'Chef@Password123')}
                disabled={submitting}
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-center transition-all cursor-pointer"
              >
                <span className="text-base block">👨‍🍳</span>
                <span className="text-[11px] font-bold text-emerald-300 block">Chef</span>
                <span className="text-[9px] text-slate-400 block">Formulations</span>
              </button>
            </div>
          </div>
        </div>

        {/* Student Project Badge */}
        <div className="text-center text-xs text-slate-500">
          Designed by <strong className="text-slate-300">MANISH BNR</strong> (USN: 2102508599) · Backend Development CIA-II
        </div>
      </div>
    </div>
  );
}

