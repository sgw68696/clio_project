import { useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import StaffRouteGuard from './StaffRouteGuard';
import { useAuth } from '@/hooks/useAuth';
import { authUserToAdminUser } from '../lib/admin-user';
import { AdminDataProvider } from '../context/AdminDataContext';

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const adminUser = authUserToAdminUser(user);

  return (
    // `portal-scope` applies the compact type scale from index.css. See the
    // comment block there for why it is scoped to the portal root instead of
    // being applied globally.
    <AdminDataProvider>
      <div className="portal-scope min-h-screen bg-gray-50 flex">
        <Sidebar
          user={adminUser}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNavigate={() => setSidebarOpen(false)}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar user={adminUser} onMenuClick={() => setSidebarOpen(true)} />
          <main className="flex-1 p-4 lg:p-5 overflow-y-auto">
            <StaffRouteGuard>
              <Outlet />
            </StaffRouteGuard>
          </main>
        </div>
      </div>
    </AdminDataProvider>
  );
};

export default AdminLayout;
