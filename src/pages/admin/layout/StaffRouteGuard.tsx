import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import { isAdminPathAllowed, staffLandingPath, LEGACY_ADMIN_HOME } from '@/lib/staff-routes';
import { useAuth } from '@/hooks/useAuth';

/**
 * Sends each staff member to their department after login, and back there
 * from any admin URL they may not open (typed, bookmarked or linked).
 * The database enforces the same limits; this keeps the UI from showing
 * pages that would only load empty or refuse.
 */
const StaffRouteGuard = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { profile, loading, error, unavailable, refetch } = usePermissions();
  const atRoot = pathname.replace(/\/+$/, '') === '/admin';

  useEffect(() => {
    if (profile?.is_disabled) {
      void (async () => {
        await signOut();
        navigate('/admin/login?disabled=1', { replace: true });
      })();
    }
  }, [profile?.is_disabled, signOut, navigate]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading permissions…
      </div>
    );
  }

  // Department migrations not deployed: the portal works as it did before.
  if (unavailable) {
    return atRoot ? <Navigate to={LEGACY_ADMIN_HOME} replace /> : <>{children}</>;
  }

  if (profile?.is_disabled) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Signing out…
      </div>
    );
  }

  // Any other failure: show nothing rather than guess at access.
  if (error || !profile) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <Lock className="mx-auto h-8 w-8 text-gray-400" />
        <h1 className="mt-3 text-base font-black text-gray-900">Could not check your access</h1>
        <p className="mt-2 text-sm text-gray-500">{error ?? 'Please try again.'}</p>
        <button
          onClick={() => void refetch()}
          className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!isAdminPathAllowed(pathname, profile)) {
    return <Navigate to={staffLandingPath(profile)} replace />;
  }

  return <>{children}</>;
};

export default StaffRouteGuard;
