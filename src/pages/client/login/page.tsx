import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, Shield } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const ClientLogin = () => {
  const navigate = useNavigate();
  const { signIn, user, mfaVerified, aalLevel, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (user && mfaVerified && aalLevel === 'aal2') {
    navigate('/client/dashboard', { replace: true });
    return null;
  }

  if (user && !mfaVerified) {
    navigate('/client/mfa/verify', { replace: true });
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: signInError, mfaRequired } = await signIn(email, password);

    if (signInError) {
      setError(signInError);
      setLoading(false);
      return;
    }

    if (mfaRequired) {
      navigate('/client/mfa/verify', { replace: true });
    } else {
      navigate('/client/dashboard', { replace: true });
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00cfff]/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#00cfff]/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="w-full max-w-md relative">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to site
          </button>
          <a
            href="https://clients.clio.com/login"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Client Portal
          </a>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-12 h-12 rounded-xl bg-[#00cfff] flex items-center justify-center text-black font-black text-xl">
              G
            </span>
            <div>
              <h1 className="text-xl font-black text-gray-900 leading-none">Genie Client Portal</h1>
              <p className="text-sm text-gray-500 mt-1">Sign in to track your case</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Email</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Password</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
            </label>

            {error && (
              <p className="text-sm text-red-600 font-semibold">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60 mt-1"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="flex items-center justify-between mt-4">
            <Link
              to="/client/forgot-password"
              className="text-sm text-gray-500 hover:text-[#00cfff] font-semibold transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          <div className="mt-5 pt-5 border-t border-gray-100">
            <div className="flex items-center justify-center gap-2 text-gray-400">
              <Shield className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold">Protected by Multi-Factor Authentication</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientLogin;
