import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ArrowLeft, Check, Copy, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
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

const MFASetup = () => {
  const navigate = useNavigate();
  const { user, enrollTOTP, verifyTOTP, signOut, loading: authLoading } = useAuth();
  const [step, setStep] = useState<'intro' | 'qr' | 'verify' | 'done'>('intro');
  const [qrUri, setQrUri] = useState('');
  const [secret, setSecret] = useState('');
  const [factorId, setFactorId] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const next = safeNext(new URLSearchParams(window.location.search).get('next'));
  const isAdminFlow = window.location.pathname.startsWith('/admin');
  const LOGIN_PATH = isAdminFlow ? '/admin/login' : '/client/login';

  useEffect(() => {
    if (!isMFAEnabled()) {
      navigate(next, { replace: true });
      return;
    }
    if (!authLoading && !user) {
      navigate(LOGIN_PATH, { replace: true });
    }
  }, [user, authLoading, navigate, LOGIN_PATH, next]);

  const handleEnroll = async () => {
    setLoading(true);
    setError('');

    const { error: enrollError, totpUri, secret: totpSecret, factorId: id } = await enrollTOTP(
      'Authenticator App'
    );

    if (enrollError) {
      setError(enrollError);
      setLoading(false);
      return;
    }

    setQrUri(totpUri || '');
    setSecret(totpSecret || '');
    setFactorId(id || '');
    setStep('qr');
    setLoading(false);
  };

  const handleCopySecret = async () => {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCodeChange = (index: number, value: string) => {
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
      setStep('done');
    }
    setLoading(false);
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
            if (step === 'qr') { setStep('intro'); return; }
            if (step === 'verify') { setStep('qr'); return; }
            await signOut();
            navigate(LOGIN_PATH, { replace: true });
          }}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          {step === 'intro' ? 'Back to login' : 'Back'}
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Step: Intro */}
          {step === 'intro' && (
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-[#00cfff]/10 flex items-center justify-center mb-4">
                <Smartphone className="w-7 h-7 text-[#00cfff]" />
              </div>
              <h1 className="text-xl font-black text-gray-900 mb-2">Set Up Authenticator</h1>
              <p className="text-sm text-gray-500 text-center mb-6">
                Add an extra layer of security to your account by enabling two-factor authentication.
              </p>

              <div className="w-full bg-gray-50 rounded-lg p-4 mb-6">
                <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-2">
                  Supported Apps
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Google Authenticator', 'Microsoft Authenticator', 'Apple Passwords', '1Password'].map(
                    (app) => (
                      <span key={app} className="text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-2.5 py-1 rounded-md">
                        {app}
                      </span>
                    )
                  )}
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-600 font-semibold mb-4">{error}</p>
              )}

              <button
                onClick={handleEnroll}
                disabled={loading}
                className="w-full bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60"
              >
                {loading ? 'Setting up...' : 'Get Started'}
              </button>
            </div>
          )}

          {/* Step: QR Code */}
          {step === 'qr' && (
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-[#00cfff]/10 flex items-center justify-center mb-4">
                <Shield className="w-7 h-7 text-[#00cfff]" />
              </div>
              <h1 className="text-xl font-black text-gray-900 mb-2">Scan QR Code</h1>
              <p className="text-sm text-gray-500 text-center mb-6">
                Open your authenticator app and scan this code
              </p>

              <div className="bg-white border-2 border-gray-100 rounded-xl p-4 mb-4">
                <QRCodeSVG value={qrUri} size={180} level="M" />
              </div>

              <div className="w-full mb-4">
                <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-1.5">
                  Or enter code manually
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono text-gray-700 break-all">
                    {secret}
                  </code>
                  <button
                    onClick={handleCopySecret}
                    className="flex-shrink-0 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
                    title="Copy secret"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              <button
                onClick={() => {
                  setStep('verify');
                  setTimeout(() => inputRefs.current[0]?.focus(), 100);
                }}
                className="w-full bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors"
              >
                I've scanned the code
              </button>
            </div>
          )}

          {/* Step: Verify Code */}
          {step === 'verify' && (
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-[#00cfff]/10 flex items-center justify-center mb-4">
                <Shield className="w-7 h-7 text-[#00cfff]" />
              </div>
              <h1 className="text-xl font-black text-gray-900 mb-2">Verify Code</h1>
              <p className="text-sm text-gray-500 text-center mb-6">
                Enter the 6-digit code from your authenticator app to confirm setup
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.every((d) => d !== '')) handleVerify(code.join(''));
                }}
                className="flex flex-col gap-4 w-full"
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
                      onChange={(e) => handleCodeChange(i, e.target.value)}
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
                  disabled={loading || code.some((d) => d === '')}
                  className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-60"
                >
                  {loading ? 'Verifying...' : 'Verify & Activate'}
                </button>
              </form>
            </div>
          )}

          {/* Step: Done */}
          {step === 'done' && (
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center mb-4">
                <Check className="w-7 h-7 text-green-600" />
              </div>
              <h1 className="text-xl font-black text-gray-900 mb-2">MFA Enabled</h1>
              <p className="text-sm text-gray-500 text-center mb-6">
                Two-factor authentication is now active on your account.
              </p>

              <button
                onClick={() => navigate(next, { replace: true })}
                className="w-full bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors"
              >
                Continue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MFASetup;
