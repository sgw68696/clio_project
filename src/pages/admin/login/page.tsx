import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, Shield, Eye, EyeOff, CheckCircle2, TimerReset } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getMFAGateState, isMFAEnabled } from '@/lib/auth';
import { isAdminUser } from '../lib/admin-user';

const GENIE_IMG = `${import.meta.env.BASE_URL}genie.webp`;
const LOGO_URL = 'https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/a726d23d-0a32-41f4-8c5c-fdc69490c1fd/logo.png?format=1500w';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionExpired = searchParams.get('expired') === '1';
  const accountDisabled = searchParams.get('disabled') === '1';
  const { signIn, signOut, user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRedirectTarget(null);
      return;
    }
    if (!isAdminUser(user)) return;
    if (!isMFAEnabled()) {
      setRedirectTarget('/admin');
      return;
    }
    let active = true;
    getMFAGateState().then((gate) => {
      if (!active) return;
      if (gate === 'ok') setRedirectTarget('/admin');
      else if (gate === 'setup')
        setRedirectTarget('/admin/mfa/setup?next=/admin');
      else if (gate === 'verify')
        setRedirectTarget('/admin/mfa/verify?next=/admin');
      else setRedirectTarget(null);
    });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  if (authLoading || (user && isAdminUser(user) && !redirectTarget)) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (user && isAdminUser(user) && redirectTarget) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: signInError, user: signedInUser } = await signIn(email, password);

    if (signInError) {
      setError(signInError);
      setLoading(false);
      return;
    }

    if (!isAdminUser(signedInUser)) {
      await signOut();
      setError('This account does not have admin access.');
      setLoading(false);
      return;
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#1a3941] flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-[#00cfff]/10 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#FFB830]/[0.06] blur-3xl pointer-events-none"></div>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] pointer-events-none"></div>

      <div className="w-full max-w-5xl relative grid lg:grid-cols-2 rounded-3xl border border-white/15 bg-[#00cfff] shadow-2xl overflow-hidden">
        <aside className="hidden lg:flex flex-col justify-between p-10 relative border-r border-white/20 bg-[linear-gradient(150deg,rgba(255,255,255,0.25),rgba(255,255,255,0)_60%)]">
          <div className="flex items-center gap-3">
            <span className="w-32 h-32 rounded-2xl flex items-center justify-center overflow-hidden">
              <img src={LOGO_URL} alt="The Legal Document GENIE" className="w-full h-full object-contain" />
            </span>
            <div>
              <div className="text-gray-900 font-black leading-none">Admin Portal</div>
              <div className="text-14px text-gray-700 mt-1 font-semibold tracking-wide">The Legal Document Genie</div>
            </div>
          </div>

          <div className="flex flex-col items-center -my-2">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <span className="absolute inset-2 rounded-full bg-white/40 blur-2xl animate-genie-glow pointer-events-none"></span>
              <img src={GENIE_IMG} alt="Legal Document Genie" className="relative w-full h-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.2)] animate-genie-float" />
            </div>
            <h2 className="text-2xl font-black text-gray-900 text-center leading-tight mt-4">
              The control center,<span className="text-[#00708a]"> always on.</span>
            </h2>
            <p className="text-sm text-gray-700 text-center leading-relaxed mt-3 mb-4">
              Sign in to monitor requests, review conversations, and manage the Genie experience.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2.5 text-sm text-gray-800">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                Approve client requests and manage cases
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                Monitor conversations and escalations
              </li>
              {isMFAEnabled() && (
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                  Secured with two-factor authentication
                </li>
              )}
            </ul>
          </div>
        </aside>

        <main className="p-8 sm:p-10">
          <div className="flex items-center justify-between mb-10">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-700 hover:text-black text-sm font-semibold cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to site
            </button>
            <button
              type="button"
              onClick={() => navigate('/client/login')}
              className="text-gray-700 hover:text-black text-sm font-semibold cursor-pointer transition-colors"
            >
              Client Portal
            </button>
          </div>

          <div className="flex lg:hidden items-center gap-3 mb-8">
            <span className="w-32 h-32 rounded-2xl flex items-center justify-center overflow-hidden">
              <img src={LOGO_URL} alt="The Legal Document GENIE" className="w-full h-full object-contain" />
            </span>
            <div>
              <div className="text-gray-900 font-black leading-none">Admin Portal</div>
              <div className="text-14px text-gray-700 mt-1 font-semibold tracking-wide">The Legal Document Genie</div>
            </div>
          </div>

          <h1 className="text-2xl font-black text-gray-900">Welcome back</h1>
          <p className="text-sm text-gray-700 mt-1 mb-8">Sign in to the control center</p>

          {sessionExpired && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-[#FFB830]/60 bg-[#FFB830]/15 px-4 py-3 text-sm text-gray-900 font-semibold">
              <TimerReset className="w-4 h-4 shrink-0 text-[#00708a]" />
              Your session has expired. Please sign in again.
            </div>
          )}
          {accountDisabled && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 font-semibold">
              Your account has been deactivated. Contact the Owner for access.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-700">Email</span>
              <div className="relative group">
                <Mail className="w-4 h-4 text-gray-400 group-focus-within:text-[#00708a] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@thelegaldocumentgenie.com"
                  autoComplete="username"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-11 pr-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] focus:ring-2 focus:ring-[#00cfff]/40 transition-all"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-700">Password</span>
              <div className="relative group">
                <Lock className="w-4 h-4 text-gray-400 group-focus-within:text-[#00708a] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-11 pr-11 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] focus:ring-2 focus:ring-[#00cfff]/40 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {error && (
              <p className="text-sm text-red-700 font-semibold">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="bg-white text-black text-sm font-black px-4 py-3.5 rounded-xl whitespace-nowrap cursor-pointer hover:bg-gray-100 border border-black/10 shadow-lg transition-all disabled:opacity-60 disabled:shadow-none mt-1"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {isMFAEnabled() && (
            <div className="mt-6 pt-6 border-t border-black/15">
              <div className="flex items-center justify-center gap-2 text-gray-700">
                <Shield className="w-3.5 h-3.5" />
                <span className="text-14px font-semibold">Protected by Multi-Factor Authentication</span>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminLogin;