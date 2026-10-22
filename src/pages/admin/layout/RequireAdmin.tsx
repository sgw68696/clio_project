import AALUGuard from '@/lib/aal-guard';

const RequireAdmin = ({ children }: { children: React.ReactNode }) => {
  return (
    <AALUGuard
      loginPath="/admin/login"
      defaultNext="/admin/dashboard"
      adminOnly
    >
      {children}
    </AALUGuard>
  );
};

export default RequireAdmin;