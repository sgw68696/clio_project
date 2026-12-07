import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { getMFAGateState, isMFAEnabled, type MFAGateState } from './auth';

interface AALUGuardProps {
  loginPath: string;
  defaultNext: string;
  adminOnly?: boolean;
  children: ReactNode;
}

/**
 * Route guard enforcing the AAL2 policy:
 * - unauthenticated        → login
 * - session at aal1 with a verified factor → MFA verify
 * - session at aal1 with no verified factor → MFA setup (TOTP is mandatory)
 * - session at aal2 (or no factors required yet) → render protected content
 * Admin routes additionally require app_metadata.role === 'admin' | 'staff'.
 * When VITE_MFA_ENABLED=false, the MFA gate is skipped (auth/role still enforced).
 */
const AALUGuard = ({
  loginPath,
  defaultNext,
  adminOnly,
  children,
}: AALUGuardProps) => {
  const { user, loading } = useAuth();
  const [gate, setGate] = useState<MFAGateState | null>(null);

  useEffect(() => {
    if (!isMFAEnabled()) {
      setGate('ok');
      return;
    }
    let active = true;
    getMFAGateState().then((state) => {
      if (active) setGate(state);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  if (loading || (user && gate === null)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (adminOnly && !['admin', 'staff'].includes(user.app_metadata?.role as string)) {
    return <Navigate to={loginPath} replace />;
  }

  if (gate !== 'ok') {
    const mfaPath = gate === 'setup' ? 'setup' : 'verify';
    const next = encodeURIComponent(defaultNext);
    const mfaPrefix = adminOnly ? '/admin/mfa' : '/client/mfa';
    return <Navigate to={`${mfaPrefix}/${mfaPath}?next=${next}`} replace />;
  }

  return <>{children}</>;
};

export default AALUGuard;