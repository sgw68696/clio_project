import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, Shield, MailCheck, EyeOff, Eye, CheckCircle2, Star } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getMFAGateState, isMFAEnabled } from '@/lib/auth';
import { postAuthTarget } from '@/lib/genie-checkout';

const GENIE_IMG = `${import.meta.env.BASE_URL}genie.webp`;
const LOGO_URL = 'https://images.squarespace-cdn.com/content/v1/66831174ab4e9136c1c7a369/a726d23d-0a32-41f4-8c5c-fdc69490c1fd/logo.png?format=1500w';

const ClientSignUp = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [alreadyExists, setAlreadyExists] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setAlreadyExists(false);
    setLoading(true);

    const { error: signUpError, emailConfirmationRequired, alreadyExists: exists } = await signUp(email, password);

    if (signUpError) {
      setError(signUpError);
      setLoading(false);
      return;
    }

    if (exists) {
      setAlreadyExists(true);
      setLoading(false);
      return;
    }

    if (emailConfirmationRequired) {
      setCheckEmail(true);
      setLoading(false);
      return;
    }

    // No language write here. signUpWithEmail sends preferred_language in the
    // signup metadata and the handle_new_user trigger writes it to
    // clients.preferred_language once, at row creation. That is the only place
    // it is ever set from a session, so it cannot drift with the site a
    // returning client happens to browse. Make.com confirms it from the order
    // once the purchase completes.

    const target = postAuthTarget();
    if (!isMFAEnabled()) {
      navigate(target, { replace: true });
      setLoading(false);
      return;
    }

    const gate = await getMFAGateState();

    if (gate === 'ok') {
      navigate(target, { replace: true });
    } else if (gate === 'verify') {
      navigate(`/client/mfa/verify?next=${encodeURIComponent(target)}`, { replace: true });
    } else {
      navigate(`/client/mfa/setup?next=${encodeURIComponent(target)}`, { replace: true });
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
              <div className="text-gray-900 font-black leading-none">Client Portal</div>
              <div className="text-14px text-gray-700 mt-1 font-semibold tracking-wide">The Legal Document Genie</div>
            </div>
          </div>

          <div className="flex flex-col items-center -my-2">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <span className="absolute inset-2 rounded-full bg-white/40 blur-2xl animate-genie-glow pointer-events-none"></span>
              <img src={GENIE_IMG} alt="Legal Document Genie" className="relative w-full h-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.2)] animate-genie-float" />
            </div>
            <h2 className="text-2xl font-black text-gray-900 text-center leading-tight mt-4">
              Your case, always
              <span className="text-[#00708a]"> within reach.</span>
            </h2>
            <p className="text-sm text-gray-700 text-center leading-relaxed mt-3">
              Create an account to track your filings, download documents, and message your team — all in one secure portal.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2.5 text-sm text-gray-800">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                Licensed &amp; bonded Legal Document Assistant in California
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                Track case status and documents in real time
              </li>
              {isMFAEnabled() && (
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-gray-900 shrink-0 mt-0.5" />
                  Secured with two-factor authentication
                </li>
              )}
            </ul>

            <div className="mt-3 rounded-2xl border border-white/30 bg-white/15 p-4">
              <div className="flex items-center gap-0.5 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 text-[#FFB830] fill-[#FFB830]" />
                ))}
              </div>
              <p className="text-sm text-gray-800 leading-relaxed">
                &ldquo;The Genie team prepared everything correctly the first time. Couldn&apos;t be happier.&rdquo;
              </p>
            </div>
          </div>
        </aside>

        <main className="p-8 sm:p-10">
          <div className="flex items-center justify-between mb-10">
            <button
              onClick={() => navigate('/client/login')}
              className="flex items-center gap-2 text-gray-700 hover:text-black text-sm font-semibold cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to login
            </button>
          </div>

          <div className="flex lg:hidden items-center gap-3 mb-8">
            <span className="w-32 h-32 rounded-2xl flex items-center justify-center overflow-hidden">
              <img src={LOGO_URL} alt="The Legal Document GENIE" className="w-full h-full object-contain" />
            </span>
            <div>
              <div className="text-gray-900 font-black leading-none">Client Portal</div>
              <div className="text-14px text-gray-700 mt-1 font-semibold tracking-wide">The Legal Document Genie</div>
            </div>
          </div>

          {alreadyExists ? (
            <div className="animate-fadeIn">
              <div className="w-14 h-14 rounded-2xl bg-white/25 flex items-center justify-center mb-4">
                <MailCheck className="w-7 h-7 text-[#B37E1A]" />
              </div>
              <h1 className="text-2xl font-black text-gray-900">Account already exists</h1>
              <p className="text-sm text-gray-700 mt-1 mb-6">
                An account for <span className="font-bold text-[#00708a]">{email}</span> already
                exists. Sign in instead — we won&apos;t send a duplicate confirmation email.
              </p>
              <Link
                to="/client/login"
                className="block w-full text-center bg-white text-black text-sm font-black px-4 py-3.5 rounded-xl hover:bg-gray-100 border border-black/10 shadow-lg transition-all"
              >
                Go to Sign In
              </Link>
              <button
                type="button"
                onClick={() => setAlreadyExists(false)}
                className="block w-full text-center mt-3 text-sm text-gray-700 hover:text-black font-semibold transition-colors cursor-pointer"
              >
                Try a different email
              </button>
            </div>
          ) : checkEmail ? (
            <div className="animate-fadeIn">
              <div className="w-14 h-14 rounded-2xl bg-white/25 flex items-center justify-center mb-4">
                <MailCheck className="w-7 h-7 text-emerald-700" />
              </div>
              <h1 className="text-2xl font-black text-gray-900">Check your email</h1>
              <p className="text-sm text-gray-700 mt-1 mb-6">
                We sent a confirmation link to <span className="font-bold text-[#00708a]">{email}</span>.
                Click it to activate your account, then sign in.
              </p>
              <div className="rounded-xl border border-white/30 bg-white/25 p-4 mb-8">
                <p className="text-xs text-gray-700 leading-relaxed">
                  After sign-in, you will be asked to set up multi-factor authentication for your
                  security.
                </p>
              </div>
              <Link
                to="/client/login"
                className="block w-full text-center bg-white text-black text-sm font-black px-4 py-3.5 rounded-xl hover:bg-gray-100 border border-black/10 shadow-lg transition-all"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-black text-gray-900">Create your account</h1>
              <p className="text-sm text-gray-700 mt-1 mb-8">Track your case with the Genie</p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-black uppercase tracking-wider text-gray-700">Email</span>
                  <div className="relative group">
                    <Mail className="w-4 h-4 text-gray-400 group-focus-within:text-[#00708a] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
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
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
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

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-black uppercase tracking-wider text-gray-700">Confirm Password</span>
                  <div className="relative group">
                    <Lock className="w-4 h-4 text-gray-400 group-focus-within:text-[#00708a] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors" />
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full bg-white border border-gray-300 rounded-xl pl-11 pr-11 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] focus:ring-2 focus:ring-[#00cfff]/40 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <div className="flex items-center gap-3 my-6">
                <div className="h-px flex-1 bg-black/15"></div>
                <span className="text-14px font-semibold tracking-wider text-gray-700 uppercase">Already a member?</span>
                <div className="h-px flex-1 bg-black/15"></div>
              </div>

              <Link
                to="/client/login"
                className="block w-full text-center border border-black/25 text-gray-900 text-sm font-black px-4 py-3 rounded-xl hover:bg-white/30 hover:border-black/50 transition-all"
              >
                Sign in to your account
              </Link>

              <div className="mt-6 pt-6 border-t border-black/15">
                <p className="text-14px text-gray-700 font-semibold text-center">
                  By creating an account, multi-factor authentication will be required to protect your
                  case information.
                </p>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default ClientSignUp;