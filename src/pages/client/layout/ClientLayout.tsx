import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useAuth } from '@/hooks/useAuth';
import { authUserToClientUser, resolveClientName } from '../lib/client-user';
import { fetchClientProfile, type ClientProfile } from '@/lib/client-journey';
import { ClientJourneyProvider } from '@/lib/client-journey-context';

const ClientLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchClientProfile().then((p) => {
      if (active) setProfile(p);
    });
    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/client/login" replace />;
  }

  const clientUser = {
    ...authUserToClientUser(user),
    name: resolveClientName(profile, authUserToClientUser(user).name),
  };

  return (
    // `portal-scope` applies the compact type scale from index.css. It lives
    // here, on the portal root, and nowhere else — which is what keeps the
    // public marketing pages and the auth screens on the larger scale.
    <div className="portal-scope min-h-screen bg-gray-50 flex">
      <Sidebar
        user={clientUser}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar user={clientUser} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-5 overflow-y-auto">
          <ClientJourneyProvider>
            <Outlet />
          </ClientJourneyProvider>
        </main>
      </div>
    </div>
  );
};

export default ClientLayout;
