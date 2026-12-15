import { createContext, useContext } from 'react';
import type { RegisterPayload } from '../services/auth.service';
import type { Usuario } from '../types/domain';

export interface AuthContextValue {
  user: Usuario | null;
  loading: boolean;
  isEntrenador: boolean;
  isAlumno: boolean;
  hasActiveSession: boolean;
  refreshActiveSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<Usuario>;
  register: (payload: RegisterPayload) => Promise<Usuario>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
