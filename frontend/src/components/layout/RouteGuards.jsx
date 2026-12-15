import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const Splash = () => (
  <div className="splash"><Loader2 className="spin" size={28} /></div>
);

export function ProtectedRoute() {
  const { user, booting } = useAuth();
  const location = useLocation();
  if (booting) return <Splash />;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

export function GuestRoute() {
  const { user, booting } = useAuth();
  if (booting) return <Splash />;
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
