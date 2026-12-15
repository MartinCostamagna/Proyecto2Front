import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';

export function AppLayout() {
  const { user, isEntrenador, isAlumno, hasActiveSession, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Cerraste sesión.');
    navigate('/auth', { replace: true });
  };

  return (
    <div className="shell">
      <aside className="side">
        <div className="logo">
          Mi Rutina
          <small>Entrenamiento</small>
        </div>

        <nav className="nav" aria-label="Secciones">
          {isAlumno && (
            <NavLink
              to="/entrenar"
              className={({ isActive }) => (isActive ? 'on' : '')}
            >
              <span>Entrenar</span>
              {hasActiveSession && (
                <i className="dot" title="Sesión en curso" />
              )}
            </NavLink>
          )}
          {isEntrenador && (
            <NavLink
              to="/rutinas"
              className={({ isActive }) => (isActive ? 'on' : '')}
            >
              <span>Rutinas</span>
            </NavLink>
          )}
          <NavLink
            to="/vinculos"
            className={({ isActive }) => (isActive ? 'on' : '')}
          >
            <span>Vínculos</span>
          </NavLink>
          <NavLink
            to="/ejercicios"
            className={({ isActive }) => (isActive ? 'on' : '')}
          >
            <span>Ejercicios</span>
          </NavLink>
          <NavLink
            to="/historial"
            className={({ isActive }) => (isActive ? 'on' : '')}
          >
            <span>Historial</span>
          </NavLink>
          <NavLink
            to="/evolucion"
            className={({ isActive }) => (isActive ? 'on' : '')}
          >
            <span>Evolución</span>
          </NavLink>
        </nav>

        {user && (
          <div className="me">
            <div>
              <b>
                {user.nombre} {user.apellido}
              </b>
              <span className="muted small">{user.email}</span>
            </div>
            <div className="chips">
              {user.roles.map((r) => (
                <span key={r} className="badge">
                  {r === 'ENTRENADOR' ? 'entrenador' : 'alumno'}
                </span>
              ))}
            </div>
            <div className="acts">
              <button
                type="button"
                className="btn sm"
                onClick={() => void handleLogout()}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
