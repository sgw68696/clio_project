import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, ArrowLeft, Key, AlertTriangle, Mail } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isMFAEnabled } from '@/lib/auth';

const MFARecovery = () => {
  const navigate = useNavigate();
  const { user, listMFAMethods, loading: authLoading } = useAuth();
  const [mfaMethods, setMfaMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdminFlow = window.location.pathname.startsWith('/admin');
  const LOGIN_PATH = isAdminFlow ? '/admin/login' : '/client/login';
  const VERIFY_PATH = isAdminFlow ? '/admin/mfa/verify' : '/client/mfa/verify';

  useEffect(() => {
    if (!isMFAEnabled()) {
      navigate(LOGIN_PATH, { replace: true });
      return;
    }
    if (!authLoading && !user) {
      navigate(LOGIN_PATH, { replace: true });
    }
  }, [user, authLoading, navigate, LOGIN_PATH]);

  useEffect(() => {
    const loadMethods = async () => {
      const methods = await listMFAMethods();
      setMfaMethods(methods);
      setLoading(false);
    };
    if (user) loadMethods();
  }, [user, listMFAMethods]);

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
          onClick={() => navigate(VERIFY_PATH)}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm font-semibold cursor-pointer transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to verification
        </button>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7 text-amber-600" />
            </div>
            <h1 className="text-xl font-black text-gray-900">Account Recovery</h1>
            <p className="text-sm text-gray-500 mt-1 text-center">
              Having trouble accessing your authenticator?
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {/* Option 1: Backup codes */}
            {isAdminFlow && (
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-2">
                <Key className="w-5 h-5 text-[#00cfff]" />
                <h2 className="text-sm font-black text-gray-900">Backup Codes</h2>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                If you saved backup codes during setup, you can use one to verify your identity.
              </p>
              <button
                onClick={() => navigate(VERIFY_PATH)}
                className="text-sm font-bold text-[#00cfff] hover:text-[#00b8e6] transition-colors cursor-pointer"
              >
                Use backup code →
              </button>
            </div>
            )}

            {/* Option 2: Another authenticator */}
            {mfaMethods.length > 1 && (
              <div className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Shield className="w-5 h-5 text-[#00cfff]" />
                  <h2 className="text-sm font-black text-gray-900">Another Device</h2>
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  If you have another device with your authenticator app, use it to get a code.
                </p>
                <button
                  onClick={() => navigate(VERIFY_PATH)}
                  className="text-sm font-bold text-[#00cfff] hover:text-[#00b8e6] transition-colors cursor-pointer"
                >
                  Try another device →
                </button>
              </div>
            )}

            {/* Option 3: Contact support */}
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-2">
                <Mail className="w-5 h-5 text-[#00cfff]" />
                <h2 className="text-sm font-black text-gray-900">Contact Support</h2>
              </div>
              <p className="text-xs text-gray-500 mb-3">
                If you've lost access to all authenticator devices, our Care Team can help with a
                controlled recovery process. You will need to verify your identity.
              </p>
              {isAdminFlow ? (
                <a
                  href="mailto:support@thelegaldocumentgenie.com?subject=MFA%20Recovery%20Request"
                  className="text-sm font-bold text-[#00cfff] hover:text-[#00b8e6] transition-colors"
                >
                  Contact Care Team →
                </a>
              ) : (
                <Link
                  to="/contact-us"
                  className="text-sm font-bold text-[#00cfff] hover:text-[#00b8e6] transition-colors cursor-pointer"
                >
                  Contact Care Team →
                </Link>
              )}
            </div>
          </div>

          <div className="mt-6 p-4 bg-red-50 rounded-xl">
            <p className="text-xs text-red-700 font-semibold">
              For your security, we cannot bypass MFA via email alone. A controlled recovery
              process is required to protect your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MFARecovery;
