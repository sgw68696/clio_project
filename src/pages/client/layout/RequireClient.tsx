import { Navigate } from 'react-router-dom';
import { getClientSession } from '../lib/session';

const RequireClient = ({ children }: { children: React.ReactNode }) => {
  const user = getClientSession();
  if (!user) {
    return <Navigate to="/client/login" replace />;
  }
  return <>{children}</>;
};

export default RequireClient;
