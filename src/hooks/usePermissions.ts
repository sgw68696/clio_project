import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { fetchStaffProfile, StaffProfileUnavailableError, type StaffProfile } from '@/lib/department-actions';

/**
 * The signed-in staff member's access level and department roles, from
 * my_staff_profile(). Drives what the UI shows; the database enforces it.
 */
export function usePermissions() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // true when the database has no department access model (pre-migration):
  // the portal then behaves as before, with the database as the only gate.
  const [unavailable, setUnavailable] = useState(false);

  const refetch = useCallback(async () => {
    if (!user?.id) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setProfile(await fetchStaffProfile());
      setError(null);
      setUnavailable(false);
    } catch (err) {
      setProfile(null);
      setUnavailable(err instanceof StaffProfileUnavailableError);
      setError(err instanceof Error ? err.message : 'Could not load permissions.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    profile,
    loading,
    error,
    refetch,
    unavailable,
    isOwner: profile?.access_level === 'owner',
    isOpsManager: profile?.access_level === 'ops_manager',
  };
}
