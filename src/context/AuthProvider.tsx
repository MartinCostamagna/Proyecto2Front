import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../services/api.client';
import { authService, type RegisterPayload } from '../services/auth.service';
import { sesionesService } from '../services/sesiones.service';
import type { Usuario } from '../types/domain';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasActiveSession, setHasActiveSession] = useState(false);

  const refreshActiveSessionFor = useCallback(async (u: Usuario | null) => {
    if (!u || !u.roles.includes('ALUMNO')) {
      setHasActiveSession(false);
      return;
    }
    try {
      const res = await sesionesService.obtenerEnCurso();
      setHasActiveSession(Boolean(res.sesion));
    } catch {
      setHasActiveSession(false);
    }
  }, []);

  const refreshActiveSession = useCallback(async () => {
    await refreshActiveSessionFor(user);
  }, [refreshActiveSessionFor, user]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setHasActiveSession(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      const token = getStoredToken();
      if (!token) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const me = await authService.me();
        if (!mounted) return;
        setUser(me);
        await refreshActiveSessionFor(me);
      } catch {
        setStoredToken(null);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, [refreshActiveSessionFor]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.login(email, password);
      setUser(res.user);
      await refreshActiveSessionFor(res.user);
      return res.user;
    },
    [refreshActiveSessionFor],
  );

  const register = useCallback(async (payload: RegisterPayload) => {
    return authService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setHasActiveSession(false);
  }, []);

  const isEntrenador = Boolean(user?.roles.includes('ENTRENADOR'));
  const isAlumno = Boolean(user?.roles.includes('ALUMNO'));

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isEntrenador,
        isAlumno,
        hasActiveSession,
        refreshActiveSession,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
