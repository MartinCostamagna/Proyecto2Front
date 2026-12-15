import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AssignRoutineModal,
  type AssignTargetOption,
} from '../../components/AssignRoutineModal';
import { ConfirmBanner } from '../../components/ConfirmBanner';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { rutinasService } from '../../services/rutinas.service';
import { vinculosService } from '../../services/vinculos.service';
import type { RutinaResumen, VinculosResponse } from '../../types/domain';
import { formatFecha } from '../../utils/format';

export function VinculosPage() {
  const { user, isEntrenador, isAlumno } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<VinculosResponse>({
    comoEntrenador: [],
    comoAlumno: [],
  });
  const [rutinas, setRutinas] = useState<RutinaResumen[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [formErr, setFormErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [confirmEnd, setConfirmEnd] = useState<{
    id: string;
    nombre: string;
  } | null>(null);
  const [assignTargetId, setAssignTargetId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [vincs, ruts] = await Promise.all([
        vinculosService.listar(),
        isEntrenador ? rutinasService.listarMias() : Promise.resolve([]),
      ]);
      setData(vincs);
      setRutinas(ruts);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron cargar los vínculos.',
      );
    } finally {
      setLoading(false);
    }
  }, [isEntrenador, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (!emailInput.trim()) {
      setFormErr('Ingresá el correo del alumno.');
      return;
    }
    setBusy(true);
    try {
      await vinculosService.solicitar(emailInput.trim());
      setEmailInput('');
      showToast(
        'Solicitud enviada. El vínculo se activa cuando el alumno la acepte.',
      );
      await loadData();
    } catch (err) {
      setFormErr(
        err instanceof ApiError
          ? err.message
          : 'No se pudo solicitar el vínculo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async (id: string) => {
    setBusy(true);
    try {
      await vinculosService.aceptar(id);
      showToast('Vínculo activo. Tu entrenador ya puede asignarte rutinas.');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo aceptar el vínculo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFinalize = async () => {
    if (!confirmEnd) return;
    setBusy(true);
    try {
      await vinculosService.finalizar(confirmEnd.id);
      setConfirmEnd(null);
      showToast('Vínculo finalizado. El historial se conserva.');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo finalizar el vínculo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const assignTargets: AssignTargetOption[] = data.comoEntrenador
    .filter((v) => v.estado === 'ACTIVO')
    .map((v) => ({ id: v.alumnoId, label: v.alumnoNombre }));
  if (isAlumno && user) {
    assignTargets.unshift({ id: user.id, label: 'Yo (autogestión)' });
  }

  return (
    <>
      <PageHeader
        title="Vínculos"
        subtitle="El entrenador solicita, el alumno acepta. Con el vínculo activo se pueden asignar rutinas y consultar el progreso."
      />

      {confirmEnd && (
        <ConfirmBanner
          message={`Se finalizará el vínculo con ${confirmEnd.nombre} y las asignaciones que dependían de él. El historial se conserva.`}
          confirmLabel="Finalizar vínculo"
          danger
          loading={busy}
          onConfirm={() => void handleFinalize()}
          onCancel={() => setConfirmEnd(null)}
        />
      )}

      {loading ? (
        <section className="panel">Cargando vínculos…</section>
      ) : (
        <>
          {isEntrenador && (
            <section className="panel">
              <h2>Mis alumnos</h2>
              <form
                className="row"
                onSubmit={(e) => void handleRequest(e)}
                noValidate
              >
                <label className="f" style={{ flex: 1, minWidth: 220 }}>
                  <span>Correo del alumno</span>
                  <input
                    type="email"
                    placeholder="alumno@correo.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className="btn primary"
                  disabled={busy}
                >
                  Solicitar vínculo
                </button>
              </form>
              {formErr && (
                <p className="err" role="alert">
                  {formErr}
                </p>
              )}

              {data.comoEntrenador.length > 0 ? (
                <ul className="list">
                  {data.comoEntrenador.map((v) => (
                    <li key={v.id}>
                      <div>
                        <b>{v.alumnoNombre}</b>{' '}
                        <span className="muted small">{v.alumnoEmail}</span>
                        <div className="small muted">
                          {v.estado === 'ACTIVO'
                            ? `Desde ${formatFecha(v.fechaInicio)} · ${
                                v.rutinaActivaNombre
                                  ? `Rutina activa: ${v.rutinaActivaNombre}`
                                  : 'Sin rutina asignada por vos'
                              }`
                            : v.estado === 'PENDIENTE'
                              ? 'Esperando que el alumno acepte'
                              : `Finalizado el ${formatFecha(v.fechaFin)}`}
                        </div>
                      </div>
                      <div className="acts">
                        <span
                          className={`badge ${
                            v.estado === 'ACTIVO'
                              ? 'ok'
                              : v.estado === 'PENDIENTE'
                                ? 'warn'
                                : ''
                          }`}
                        >
                          {v.estado.toLowerCase()}
                        </span>
                        {v.estado === 'ACTIVO' && (
                          <>
                            <button
                              type="button"
                              className="btn sm primary"
                              onClick={() => setAssignTargetId(v.alumnoId)}
                            >
                              Asignar rutina
                            </button>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() =>
                                navigate(`/historial?alumnoId=${v.alumnoId}`)
                              }
                            >
                              Ver progreso
                            </button>
                            <button
                              type="button"
                              className="btn sm danger"
                              onClick={() =>
                                setConfirmEnd({
                                  id: v.id,
                                  nombre: v.alumnoNombre,
                                })
                              }
                            >
                              Finalizar
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Todavía no tenés vínculos.</p>
              )}

              {isAlumno && user && (
                <div className="banner">
                  <p>
                    <b>Autogestión:</b> como tenés ambos roles podés asignarte
                    tus propias rutinas sin vínculo.
                  </p>
                  <button
                    type="button"
                    className="btn sm primary"
                    onClick={() => setAssignTargetId(user.id)}
                  >
                    Asignarme una rutina
                  </button>
                </div>
              )}
            </section>
          )}

          {isAlumno && (
            <section className="panel">
              <h2>Mis entrenadores</h2>
              {data.comoAlumno.length > 0 ? (
                <ul className="list">
                  {data.comoAlumno.map((v) => (
                    <li key={v.id}>
                      <div>
                        <b>{v.entrenadorNombre}</b>{' '}
                        <span className="muted small">
                          {v.entrenadorEmail}
                        </span>
                        <div className="small muted">
                          {v.estado === 'PENDIENTE'
                            ? 'Te envió una solicitud'
                            : v.estado === 'ACTIVO'
                              ? `Desde ${formatFecha(v.fechaInicio)}`
                              : `Finalizado el ${formatFecha(v.fechaFin)}`}
                        </div>
                      </div>
                      <div className="acts">
                        <span
                          className={`badge ${
                            v.estado === 'ACTIVO'
                              ? 'ok'
                              : v.estado === 'PENDIENTE'
                                ? 'warn'
                                : ''
                          }`}
                        >
                          {v.estado.toLowerCase()}
                        </span>
                        {v.estado === 'PENDIENTE' && (
                          <button
                            type="button"
                            className="btn sm primary"
                            disabled={busy}
                            onClick={() => void handleAccept(v.id)}
                          >
                            Aceptar
                          </button>
                        )}
                        {v.estado === 'ACTIVO' && (
                          <button
                            type="button"
                            className="btn sm danger"
                            onClick={() =>
                              setConfirmEnd({
                                id: v.id,
                                nombre: v.entrenadorNombre,
                              })
                            }
                          >
                            Finalizar
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  No tenés solicitudes ni entrenadores vinculados.
                </p>
              )}
            </section>
          )}
        </>
      )}

      {assignTargetId && (
        <AssignRoutineModal
          alumnos={assignTargets}
          rutinas={rutinas}
          defaultAlumnoId={assignTargetId}
          onClose={() => setAssignTargetId(null)}
          onAssigned={(reemplazo) => {
            setAssignTargetId(null);
            showToast(
              reemplazo
                ? 'Asignación creada. La anterior se finalizó.'
                : 'Rutina asignada. Toma siempre la versión vigente.',
            );
            void loadData();
          }}
        />
      )}
    </>
  );
}
