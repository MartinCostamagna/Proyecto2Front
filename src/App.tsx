import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import { ToastProvider } from './context/ToastProvider';
import { useAuth } from './context/auth-context';
import { AppLayout } from './layouts/AppLayout';
import { EntrenarPage } from './pages/alumno/EntrenarPage';
import { AuthPage } from './pages/auth/AuthPage';
import { RutinaEditorPage } from './pages/entrenador/RutinaEditorPage';
import { RutinasPage } from './pages/entrenador/RutinasPage';
import { EjerciciosPage } from './pages/shared/EjerciciosPage';
import { EvolucionPage } from './pages/shared/EvolucionPage';
import { HistorialPage } from './pages/shared/HistorialPage';
import { SesionDetallePage } from './pages/shared/SesionDetallePage';
import { VinculosPage } from './pages/shared/VinculosPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

function DefaultRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  return (
    <Navigate
      to={user.roles.includes('ALUMNO') ? '/entrenar' : '/rutinas'}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/entrenar"
                element={
                  <ProtectedRoute requiredRole="ALUMNO">
                    <EntrenarPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rutinas"
                element={
                  <ProtectedRoute requiredRole="ENTRENADOR">
                    <RutinasPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rutinas/nueva"
                element={
                  <ProtectedRoute requiredRole="ENTRENADOR">
                    <RutinaEditorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rutinas/:id/editar"
                element={
                  <ProtectedRoute requiredRole="ENTRENADOR">
                    <RutinaEditorPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/vinculos" element={<VinculosPage />} />
              <Route path="/ejercicios" element={<EjerciciosPage />} />
              <Route path="/historial" element={<HistorialPage />} />
              <Route path="/historial/:id" element={<SesionDetallePage />} />
              <Route path="/evolucion" element={<EvolucionPage />} />
            </Route>
            <Route path="*" element={<DefaultRedirect />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
