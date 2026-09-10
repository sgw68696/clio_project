import { getSession } from '../lib/session';

const RequireAdmin = ({ children }: { children: React.ReactNode }) => {
  const user = getSession();
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

export default RequireAdmin;
