import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const ClientForgotPassword = () => {
  const navigate = useNavigate();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: resetError } = await resetPassword(email);

    if (resetError) {
      setError(resetError);
      setLoading(false);
      return;
    }

    setSubmitted(true);
    setLoading(false);
  };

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
            <span className="w-12 h-12 rounded-xl bg-[#00cfff]/10 flex items-center justify-center text-[#00cfff]">
              <Mail className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-xl font-black text-gray-900 leading-none">Reset Password</h1>
              <p className="text-sm text-gray-500 mt-1">We will email you a secure reset link</p>
            </div>
          </div>

          {submitted ? (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
              <p className="text-sm text-emerald-800 font-semibold">
                If an account exists for <span className="font-black">{email}</span>, a password reset
                link is on its way.
              </p>
              <p className="text-xs text-emerald-700 mt-2">
                For your security, multi-factor authentication is still required after you set a new
                password.
              </p>
            </div>
          ) : (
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

              {error && (
                <p className="text-sm text-red-600 font-semibold">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60 mt-1"
              >
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <p className="text-xs text-gray-400 text-center mt-5">
            <Link to="/client/login" className="font-semibold hover:text-[#00cfff] transition-colors">
              Remembered your password? Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClientForgotPassword;