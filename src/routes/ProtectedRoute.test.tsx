import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../context/auth-context';
import type { Usuario } from '../types/domain';
import { ProtectedRoute } from './ProtectedRoute';

function renderWithAuth(
  value: Partial<AuthContextValue>,
  initialPath = '/privado',
  requiredRole?: 'ENTRENADOR' | 'ALUMNO',
) {
  const ctx: AuthContextValue = {
    user: null,
    loading: false,
    isEntrenador: false,
    isAlumno: false,
    hasActiveSession: false,
    refreshActiveSession: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...value,
  };

  return render(
    <AuthContext.Provider value={ctx}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/auth" element={<div>Pantalla Auth</div>} />
          <Route path="/entrenar" element={<div>Pantalla Entrenar</div>} />
          <Route path="/rutinas" element={<div>Pantalla Rutinas</div>} />
          <Route
            path="/privado"
            element={
              <ProtectedRoute requiredRole={requiredRole}>
                <div>Contenido Protegido</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const makeUser = (roles: Array<'ENTRENADOR' | 'ALUMNO'>): Usuario => ({
  id: 'u1',
  nombre: 'Laura',
  apellido: 'Benítez',
  fechaNacimiento: '1990-01-01',
  email: 'laura@demo.com',
  roles,
});

describe('ProtectedRoute', () => {
  it('muestra indicador mientras carga y redirige a /auth sin usuario', () => {
    const { unmount } = renderWithAuth({ loading: true });
    expect(screen.getByText('Cargando sesión…')).toBeInTheDocument();
    unmount();

    renderWithAuth({ loading: false, user: null });
    expect(screen.getByText('Pantalla Auth')).toBeInTheDocument();
  });

  it('redirige al dashboard por rol si falta el rol requerido', () => {
    const { unmount } = renderWithAuth(
      { user: makeUser(['ALUMNO']), isAlumno: true },
      '/privado',
      'ENTRENADOR',
    );
    expect(screen.getByText('Pantalla Entrenar')).toBeInTheDocument();
    unmount();

    renderWithAuth(
      { user: makeUser(['ENTRENADOR']), isEntrenador: true },
      '/privado',
      'ALUMNO',
    );
    expect(screen.getByText('Pantalla Rutinas')).toBeInTheDocument();
  });

  it('renderiza hijos cuando el usuario cumple el rol requerido', () => {
    renderWithAuth(
      { user: makeUser(['ENTRENADOR']), isEntrenador: true },
      '/privado',
      'ENTRENADOR',
    );
    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });
});
