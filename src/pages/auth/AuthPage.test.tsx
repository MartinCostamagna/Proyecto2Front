import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../../context/auth-context';
import { ToastContext } from '../../context/toast-context';
import { AuthPage } from './AuthPage';

function renderAuthPage(overrides?: Partial<AuthContextValue>) {
  const showToast = vi.fn();
  const login = vi.fn().mockResolvedValue({
    id: 'u1',
    nombre: 'Martín',
    apellido: 'Gómez',
    fechaNacimiento: '1996-01-01',
    email: 'martin@demo.com',
    roles: ['ALUMNO'],
  });
  const register = vi.fn().mockResolvedValue({
    id: 'u2',
    nombre: 'Sofía',
    apellido: 'Ruiz',
    fechaNacimiento: '1993-05-05',
    email: 'sofia@demo.com',
    roles: ['ENTRENADOR', 'ALUMNO'],
  });

  const ctx: AuthContextValue = {
    user: null,
    loading: false,
    isEntrenador: false,
    isAlumno: false,
    hasActiveSession: false,
    refreshActiveSession: vi.fn(),
    login,
    register,
    logout: vi.fn(),
    ...overrides,
  };

  render(
    <ToastContext.Provider value={{ showToast }}>
      <AuthContext.Provider value={ctx}>
        <MemoryRouter initialEntries={['/auth']}>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/entrenar" element={<div>Vista Entrenar</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastContext.Provider>,
  );

  return { login, register, showToast };
}

describe('AuthPage', () => {
  it('valida campos requeridos en login e inicia sesión exitosamente', async () => {
    const user = userEvent.setup();
    const { login, showToast } = renderAuthPage();

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ingresá tu correo electrónico y tu contraseña.',
    );

    await user.type(screen.getByLabelText('Correo electrónico'), 'martin@demo.com');
    await user.type(screen.getByLabelText('Contraseña'), 'demo1234');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(login).toHaveBeenCalledWith('martin@demo.com', 'demo1234');
    expect(showToast).toHaveBeenCalledWith('Hola, Martín.');
    expect(screen.getByText('Vista Entrenar')).toBeInTheDocument();
  });

  it('valida roles y fecha futura en registro, y registra usuario dual', async () => {
    const user = userEvent.setup();
    const { register, showToast } = renderAuthPage();

    await user.click(screen.getByRole('tab', { name: 'Crear cuenta' }));
    await user.type(screen.getByLabelText('Nombre'), 'Sofía');
    await user.type(screen.getByLabelText('Apellido'), 'Ruiz');
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1993-05-05');
    await user.type(screen.getByLabelText('Correo electrónico'), 'sofia@demo.com');
    await user.type(screen.getByLabelText('Contraseña'), 'clave123');

    // Sin rol -> muestra alerta
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Elegí al menos un rol: entrenador, alumno o ambos.',
    );

    await user.click(screen.getByLabelText(/Entrenador/));
    await user.click(screen.getByLabelText(/Alumno/));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(register).toHaveBeenCalledWith({
      nombre: 'Sofía',
      apellido: 'Ruiz',
      fechaNacimiento: '1993-05-05',
      email: 'sofia@demo.com',
      password: 'clave123',
      roles: ['ENTRENADOR', 'ALUMNO'],
    });
    expect(showToast).toHaveBeenCalledWith(
      'Cuenta creada. Iniciá sesión con tu correo y contraseña.',
    );
  });
});
