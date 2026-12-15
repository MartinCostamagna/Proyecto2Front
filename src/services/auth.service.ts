import type { RolUsuario, Usuario } from '../types/domain';
import { apiRequest, setStoredToken } from './api.client';

export interface AuthLoginResponse {
  accessToken: string;
  user: Usuario;
}

export interface RegisterPayload {
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  email: string;
  password: string;
  roles: RolUsuario[];
}

export const authService = {
  async login(email: string, password: string): Promise<AuthLoginResponse> {
    const res = await apiRequest<AuthLoginResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
      skipAuthRedirect: true,
    });
    setStoredToken(res.accessToken);
    return res;
  },

  register(payload: RegisterPayload): Promise<Usuario> {
    return apiRequest<Usuario>('/auth/register', {
      method: 'POST',
      body: payload,
      skipAuthRedirect: true,
    });
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
        skipAuthRedirect: true,
      });
    } finally {
      setStoredToken(null);
    }
  },

  me(): Promise<Usuario> {
    return apiRequest<Usuario>('/auth/me');
  },
};
