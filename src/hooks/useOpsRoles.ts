import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

export type OpsRole = 'intake_agent' | 'preparer' | 'qc_reviewer' | 'approver';

const OPS_ROLES: OpsRole[] = ['intake_agent', 'preparer', 'qc_reviewer', 'approver'];

/** Active operational roles held by the signed-in admin/staff user. */
export function useOpsRoles() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<OpsRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!user?.id) {
      setRoles([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('staff_ops_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('is_active', true);

    if (queryError) {
      setRoles([]);
      setError(queryError.message || 'Could not load operational roles.');
    } else {
      setRoles(
        (data ?? [])
          .map((row) => row.role as OpsRole)
          .filter((role) => OPS_ROLES.includes(role)),
      );
      setError(null);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { roles, loading, error, refetch };
}
