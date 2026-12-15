import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import type { RolUsuario } from '../../types/domain';
import { todayIsoDate } from '../../utils/format';

export function AuthPage() {
  const { user, loading, login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'reg'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [roles, setRoles] = useState<RolUsuario[]>([]);
  const [regErr, setRegErr] = useState('');

  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return (
      <Navigate
        to={user.roles.includes('ALUMNO') ? '/entrenar' : '/rutinas'}
        replace
      />
    );
  }

  const toggleRole = (rol: RolUsuario) => {
    setRoles((prev) =>
      prev.includes(rol) ? prev.filter((r) => r !== rol) : [...prev, rol],
    );
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    if (!loginEmail.trim() || !loginPass) {
      setLoginErr('Ingresá tu correo electrónico y tu contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const logged = await login(loginEmail.trim(), loginPass);
      showToast(`Hola, ${logged.nombre}.`);
      navigate(logged.roles.includes('ALUMNO') ? '/entrenar' : '/rutinas', {
        replace: true,
      });
    } catch (err) {
      setLoginErr(
        err instanceof ApiError
          ? err.message
          : 'No se pudo iniciar sesión.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setRegErr('');

    const missing: string[] = [];
    if (!nombre.trim()) missing.push('Nombre');
    if (!apellido.trim()) missing.push('Apellido');
    if (!fechaNacimiento) missing.push('Fecha de nacimiento');
    if (!regEmail.trim()) missing.push('Correo electrónico');
    if (!regPass) missing.push('Contraseña');
    if (missing.length > 0) {
      setRegErr(`Falta completar: ${missing.join(', ')}.`);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setRegErr('Ingresá un correo electrónico válido.');
      return;
    }
    if (fechaNacimiento > todayIsoDate()) {
      setRegErr('La fecha de nacimiento no puede ser posterior a hoy.');
      return;
    }
    if (regPass.length < 6) {
      setRegErr('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (roles.length === 0) {
      setRegErr('Elegí al menos un rol: entrenador, alumno o ambos.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        fechaNacimiento,
        email: regEmail.trim(),
        password: regPass,
        roles,
      });
      showToast('Cuenta creada. Iniciá sesión con tu correo y contraseña.');
      setLoginEmail(regEmail.trim());
      setLoginPass('');
      setTab('login');
    } catch (err) {
      setRegErr(
        err instanceof ApiError
          ? err.message
          : 'No se pudo crear la cuenta.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-inner">
        <div>
          <h1 className="brand">Mi Rutina</h1>
          <p className="muted">
            Rutinas con historial de versiones, sesiones reales y evolución de
            cargas.
          </p>
        </div>

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            className={`tab ${tab === 'login' ? 'on' : ''}`}
            onClick={() => {
              setTab('login');
              setLoginErr('');
            }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            className={`tab ${tab === 'reg' ? 'on' : ''}`}
            onClick={() => {
              setTab('reg');
              setRegErr('');
            }}
          >
            Crear cuenta
          </button>
        </div>

        {tab === 'login' ? (
          <form
            className="panel"
            autoComplete="on"
            onSubmit={(e) => void handleLogin(e)}
            noValidate
          >
            <label className="f">
              <span>Correo electrónico</span>
              <input
                type="email"
                autoComplete="username"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </label>
            <label className="f">
              <span>Contraseña</span>
              <input
                type="password"
                autoComplete="current-password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
              />
            </label>
            {loginErr && (
              <p className="err" role="alert">
                {loginErr}
              </p>
            )}
            <button
              type="submit"
              className="btn primary"
              disabled={submitting}
            >
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>
        ) : (
          <form
            className="panel"
            onSubmit={(e) => void handleRegister(e)}
            noValidate
          >
            <div className="formgrid">
              <label className="f">
                <span>Nombre</span>
                <input
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  autoComplete="given-name"
                />
              </label>
              <label className="f">
                <span>Apellido</span>
                <input
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  autoComplete="family-name"
                />
              </label>
              <label className="f">
                <span>Fecha de nacimiento</span>
                <input
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                />
              </label>
              <label className="f">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  autoComplete="email"
                />
              </label>
              <label className="f">
                <span>Contraseña</span>
                <input
                  type="password"
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
            </div>

            <fieldset
              style={{
                border: 0,
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <legend
                className="small muted"
                style={{ padding: 0, marginBottom: 4 }}
              >
                Rol (elegí uno o ambos)
              </legend>
              <label className="chk">
                <input
                  type="checkbox"
                  checked={roles.includes('ENTRENADOR')}
                  onChange={() => toggleRole('ENTRENADOR')}
                />
                Entrenador: diseño rutinas y las asigno
              </label>
              <label className="chk">
                <input
                  type="checkbox"
                  checked={roles.includes('ALUMNO')}
                  onChange={() => toggleRole('ALUMNO')}
                />
                Alumno: ejecuto entrenamientos y sigo mi evolución
              </label>
            </fieldset>

            <p className="small muted">
              Con ambos roles podés usar el modo autogestión: diseñás tus
              rutinas y las ejecutás.
            </p>

            {regErr && (
              <p className="err" role="alert">
                {regErr}
              </p>
            )}

            <button
              type="submit"
              className="btn primary"
              disabled={submitting}
            >
              {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
