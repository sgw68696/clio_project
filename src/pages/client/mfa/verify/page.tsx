import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isMFAEnabled } from '@/lib/auth';

function fallbackNext(): string {
  return window.location.pathname.startsWith('/admin')
    ? '/admin/dashboard'
    : '/client/dashboard';
}

function safeNext(raw: string | null): string {
  const fallback = fallbackNext();
  if (!raw) return fallback;
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('://')) return raw;
  return fallback;
}

const MFAVerify = () => {
  const navigate = useNavigate();
  const { user, mfaVerified, aalLevel, verifyTOTP, listMFAMethods, signOut, loading: authLoading } = useAuth();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [factorId, setFactorId] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const isAdminFlow = window.location.pathname.startsWith('/admin');
  const LOGIN_PATH = isAdminFlow ? '/admin/login' : '/client/login';
  const SETUP_PATH = isAdminFlow ? '/admin/mfa/setup' : '/client/mfa/setup';

  const next = safeNext(new URLSearchParams(window.location.search).get('next'));

  useEffect(() => {
    if (!isMFAEnabled()) {
      navigate(next, { replace: true });
      return;
    }
    if (!authLoading && !user) {
      navigate(LOGIN_PATH, { replace: true });
    }
  }, [user, authLoading, navigate, LOGIN_PATH, next]);

  useEffect(() => {
    if (!authLoading && user && mfaVerified && aalLevel === 'aal2') {
      navigate(next, { replace: true });
    }
  }, [user, authLoading, mfaVerified, aalLevel, navigate, next]);

  useEffect(() => {
    if (!authLoading && user) {
      inputRefs.current[0]?.focus();
      listMFAMethods().then((methods) => {
        const totp = methods.find((m) => m.type === 'totp' && m.status === 'verified');
        if (totp) {
          setFactorId(totp.id);
        } else {
          navigate(`${SETUP_PATH}?next=${encodeURIComponent(next)}`, { replace: true });
        }
      });
    }
  }, [authLoading, user, listMFAMethods, navigate, next, SETUP_PATH]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);
    setError('');

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    setCode(pasted.split(''));
    setError('');
  };

  const handleVerify = async (codeStr: string) => {
    if (codeStr.length !== 6 || !factorId) return;

    setLoading(true);
    const { error: verifyError } = await verifyTOTP(factorId, codeStr);

    if (verifyError) {
      setError('Invalid code. Please try again.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } else {
      navigate(next, { replace: true });
    }
    setLoading(false);
  };

  const handleResend = () => {
    setCode(['', '', '', '', '', '']);
    setError('');
    inputRefs.current[0]?.focus();
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00cfff]/10 -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#00cfff]/5 translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="w-full max-w-md relative">
        <button
          onClick={async () => {
            await signOut();
            navigate(LOGIN_PATH, { replace: true });
          }}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to login
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#00cfff]/10 flex items-center justify-center mb-4">
              <Shield className="w-7 h-7 text-[#00cfff]" />
            </div>
            <h1 className="text-xl font-black text-gray-900">Two-Factor Authentication</h1>
            <p className="text-sm text-gray-500 mt-1 text-center">
              Enter the 6-digit code from your authenticator app
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (code.every((d) => d !== '')) handleVerify(code.join(''));
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex justify-center gap-2.5" onPaste={handlePaste}>
              {code.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-12 h-14 text-center text-xl font-black text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-[#00cfff] transition-colors"
                />
              ))}
            </div>

            {error && (
              <p className="text-sm text-red-600 font-semibold text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || code.some((d) => d === '') || !factorId}
              className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60 mt-1"
            >
              {loading ? 'Verifying...' : 'Verify'}
            </button>
          </form>

          <div className="flex flex-col items-center gap-3 mt-5 pt-5 border-t border-gray-100">
            <button
              onClick={handleResend}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#00cfff] font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Clear and try again
            </button>
            <button
              onClick={() => navigate('/client/mfa/recovery')}
              className="text-sm text-gray-400 hover:text-gray-600 font-semibold transition-colors cursor-pointer"
            >
              Lost access to your authenticator?
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MFAVerify;
