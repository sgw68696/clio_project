import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Smartphone, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getAssuranceLevel, listMFAMethods } from '@/lib/auth';

const ClientResetPassword = () => {
  const navigate = useNavigate();
  const { updatePassword, signOut, verifyTOTP, loading: authLoading, user } = useAuth();
  const [gate, setGate] = useState<'checking' | 'password' | 'totp' | 'invalid'>('checking');
  const [factorId, setFactorId] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (authLoading || done) return;
    let active = true;
    const userRef = { current: user };
    const failTimer = window.setTimeout(() => {
      if (active && !userRef.current) {
        console.log('[reset-gate] -> setGate(invalid), still no user after grace period');
        setGate('invalid');
      }
    }, 2500);
    (async () => {
      if (!active) return;
      // TEMP DEBUG — remove after diagnosing reset flow
      console.log('[reset-gate] start. authLoading:', authLoading, 'user:', user?.email ?? 'NULL');
      if (!user) {
        console.log('[reset-gate] user null — waiting for session/PKCE exchange...');
        return;
      }
      const aal = await getAssuranceLevel();
      if (!active) return;
      console.log('[reset-gate] assurance level:', aal);
      if (aal === 'aal2') {
        setGate('password');
        return;
      }
      const methods = await listMFAMethods();
      if (!active) return;
      console.log(
        '[reset-gate] mfa methods:',
        methods.map((m) => ({ type: m.type, status: m.status, id: m.id }))
      );
      const totp = methods.find((m) => m.type === 'totp' && m.status === 'verified');
      console.log('[reset-gate] verified totp factor:', totp?.id ?? 'NONE');
      if (totp) {
        setFactorId(totp.id);
        setGate('totp');
      } else {
        setGate('password');
      }
    })();
    return () => {
      active = false;
      window.clearTimeout(failTimer);
    };
  }, [authLoading, user, done]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (gate === 'totp' && totpCode.length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setError('');
    setLoading(true);

    // TEMP DEBUG — remove after diagnosing reset flow
    console.log('[reset-submit] gate:', gate, 'factorId:', factorId, 'url:', window.location.href);

    if (gate === 'totp' && factorId) {
      const { error: verifyError } = await verifyTOTP(factorId, totpCode);
      console.log('[reset-submit] verifyTOTP error:', verifyError);
      if (verifyError) {
        setError('Invalid authenticator code. Please try again.');
        setTotpCode('');
        setLoading(false);
        return;
      }
    }

    const { error: updateError } = await updatePassword(password);
    console.log('[reset-submit] updatePassword error:', updateError);

    if (updateError) {
      const low = updateError.toLowerCase();
      const mfaGateBlocked = low.includes('aal2') || low.includes('insufficient_aal');
      const needsLink =
        !mfaGateBlocked &&
        (low.includes('reauthentication') || low.includes('session'));
      setError(
        mfaGateBlocked
          ? 'Verify your authenticator code first, then try again.'
          : needsLink
            ? 'This reset link is no longer valid. Please start a new password reset from the login page.'
            : updateError
      );
      setLoading(false);
      return;
    }

    await signOut();
    setLoading(false);
    setDone(true);
  };

  if (authLoading || gate === 'checking') {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00cfff]/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#00cfff]/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

        <div className="w-full max-w-md relative">
          <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
              <ShieldCheck className="w-7 h-7 text-emerald-600" />
            </div>
            <h1 className="text-xl font-black text-gray-900 mb-2">Password Updated</h1>
            <p className="text-sm text-gray-500 mb-6">
              Your password has been changed. Sign in again — multi-factor authentication is still
              required to access your portal.
            </p>
            <button
              onClick={() => navigate('/client/login', { replace: true })}
              className="w-full bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gate === 'invalid') {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00cfff]/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#00cfff]/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

        <div className="w-full max-w-md relative">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center text-red-500">
                <ShieldCheck className="w-6 h-6" />
              </span>
              <div>
                <h1 className="text-xl font-black text-gray-900 leading-none">Reset Link Invalid</h1>
                <p className="text-sm text-gray-500 mt-1">This link is expired or was already used</p>
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Reset links are single-use and expire quickly. Please request a new link and open the
              most recent email.
            </p>

            <button
              onClick={() => navigate('/client/forgot-password', { replace: true })}
              className="w-full bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors mb-3"
            >
              Request a New Reset Link
            </button>
            <button
              onClick={() => navigate('/client/login')}
              className="w-full text-sm text-gray-500 font-semibold hover:text-gray-800 transition-colors cursor-pointer"
            >
              Back to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00cfff]/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#00cfff]/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="w-full max-w-md relative">
        <button
          onClick={() => navigate('/client/login')}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to login
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-12 h-12 rounded-xl bg-[#00cfff] flex items-center justify-center text-black font-black text-xl">
              G
            </span>
            <div>
              <h1 className="text-xl font-black text-gray-900 leading-none">Set a New Password</h1>
              <p className="text-sm text-gray-500 mt-1">Choose a strong, unique password</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">New Password</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Confirm Password</span>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              </div>
            </label>

            {gate === 'totp' && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-black uppercase tracking-wider text-gray-500">Authenticator Code</span>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => {
                      setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="6-digit code"
                    autoComplete="one-time-code"
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
                  />
                </div>
                <span className="text-14px text-gray-400 font-semibold">
                  Enter the 6-digit code from your authenticator app to confirm this change.
                </span>
              </label>
            )}

            {error && (
              <p className="text-sm text-red-600 font-semibold">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60 mt-1"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-14px text-gray-400 font-semibold text-center">
              Changing your password will not remove your multi-factor authentication. You will need
              to verify again on your next sign-in.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientResetPassword;