import { Navigate } from 'react-router-dom';
import AALUGuard from '@/lib/aal-guard';
import { useAuth } from '@/hooks/useAuth';
import { isAdminUser } from '@/pages/admin/lib/admin-user';

const RequireClient = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    );
  }

  if (user && isAdminUser(user)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <AALUGuard loginPath="/client/login" defaultNext="/client/dashboard">
      {children}
    </AALUGuard>
  );
};

export default RequireClient;