import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import type { RolUsuario } from '../types/domain';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: RolUsuario;
}

export function ProtectedRoute({
  children,
  requiredRole,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth">
        <div className="panel">Cargando sesión…</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (requiredRole && !user.roles.includes(requiredRole)) {
    const fallback = user.roles.includes('ALUMNO') ? '/entrenar' : '/rutinas';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
