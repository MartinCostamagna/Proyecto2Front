import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { EvolutionChart } from '../../components/EvolutionChart';
import { PageHeader } from '../../components/PageHeader';
import {
  StudentSelector,
  type SubjectOption,
} from '../../components/StudentSelector';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { evolucionService } from '../../services/sesiones.service';
import { vinculosService } from '../../services/vinculos.service';
import type {
  EjercicioEvolucionItem,
  EvolucionResponse,
} from '../../types/domain';
import { formatFecha, formatKg } from '../../utils/format';

export function EvolucionPage() {
  const { user, isAlumno, isEntrenador } = useAuth();
  const { showToast } = useToast();

  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedAlumnoId, setSelectedAlumnoId] = useState('');
  const [ejercicios, setEjercicios] = useState<EjercicioEvolucionItem[]>([]);
  const [selectedEjId, setSelectedEjId] = useState('');
  const [evolucion, setEvolucion] = useState<EvolucionResponse | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);

  const loadSubjects = useCallback(async () => {
    try {
      const opts: SubjectOption[] = [];
      if (isAlumno && user) {
        opts.push({
          id: user.id,
          label: `Yo (${user.nombre} ${user.apellido})`,
        });
      }
      if (isEntrenador) {
        const vincs = await vinculosService.listar();
        vincs.comoEntrenador
          .filter((v) => v.estado === 'ACTIVO')
          .forEach((v) =>
            opts.push({ id: v.alumnoId, label: v.alumnoNombre }),
          );
      }
      setSubjects(opts);
      setSelectedAlumnoId(opts[0]?.id ?? '');
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Error al cargar los alumnos.',
      );
    } finally {
      setLoadingInit(false);
    }
  }, [isAlumno, isEntrenador, showToast, user]);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    if (!selectedAlumnoId) {
      setEjercicios([]);
      setSelectedEjId('');
      setEvolucion(null);
      return;
    }
    let active = true;
    const param =
      user && selectedAlumnoId === user.id ? undefined : selectedAlumnoId;

    evolucionService
      .ejercicios(param)
      .then((res) => {
        if (!active) return;
        setEjercicios(res);
        setSelectedEjId(res[0]?.id ?? '');
      })
      .catch((err) => {
        if (active) {
          showToast(
            err instanceof ApiError
              ? err.message
              : 'No se pudieron cargar los ejercicios.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [selectedAlumnoId, showToast, user]);

  useEffect(() => {
    if (!selectedAlumnoId || !selectedEjId) {
      setEvolucion(null);
      return;
    }
    let active = true;
    setLoadingChart(true);
    const param =
      user && selectedAlumnoId === user.id ? undefined : selectedAlumnoId;

    evolucionService
      .consultar(selectedEjId, param)
      .then((res) => {
        if (active) setEvolucion(res);
      })
      .catch((err) => {
        if (active) {
          showToast(
            err instanceof ApiError
              ? err.message
              : 'No se pudo calcular la evolución.',
          );
        }
      })
      .finally(() => {
        if (active) setLoadingChart(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAlumnoId, selectedEjId, showToast, user]);

  if (loadingInit) {
    return (
      <>
        <PageHeader title="Evolución" />
        <section className="panel">Cargando evolución…</section>
      </>
    );
  }

  if (subjects.length === 0) {
    return (
      <>
        <PageHeader title="Evolución" />
        <EmptyState
          title="Sin alumnos para consultar"
          message="Necesitás un vínculo activo con un alumno para ver su evolución."
          action={
            <Link to="/vinculos" className="btn primary">
              Ir a vínculos
            </Link>
          }
        />
      </>
    );
  }

  const subject = subjects.find((s) => s.id === selectedAlumnoId);
  const isTiempo = evolucion?.tipoRegistro === 'TIEMPO';
  const chartPoints =
    evolucion?.puntos
      .filter((p) =>
        isTiempo
          ? p.mejorDuracionSegundos !== null
          : p.mejor1RMEstimadoKg !== null,
      )
      .map((p) => ({
        fecha: p.fecha,
        value: isTiempo
          ? (p.mejorDuracionSegundos as number)
          : (p.mejor1RMEstimadoKg as number),
        esPR: p.esRecordPersonal,
      })) ?? [];

  return (
    <>
      <PageHeader
        title="Evolución"
        subtitle={
          subject
            ? `Progreso de ${subject.label} por ejercicio. Solo cuentan sesiones finalizadas.`
            : undefined
        }
      />

      <StudentSelector
        subjects={subjects}
        selectedId={selectedAlumnoId}
        onChange={(id) => {
          setSelectedAlumnoId(id);
          setSelectedEjId('');
          setEvolucion(null);
        }}
      />

      {ejercicios.length === 0 ? (
        <EmptyState
          title="Todavía no hay datos"
          message="La evolución se calcula con series de sesiones finalizadas."
        />
      ) : (
        <>
          <section className="panel">
            <label className="f" style={{ maxWidth: 320 }}>
              <span>Ejercicio</span>
              <select
                value={selectedEjId}
                onChange={(e) => setSelectedEjId(e.target.value)}
              >
                {ejercicios.map((ej) => (
                  <option key={ej.id} value={ej.id}>
                    {ej.nombre}
                  </option>
                ))}
              </select>
            </label>

            {loadingChart || !evolucion ? (
              <p className="muted">Calculando métricas…</p>
            ) : (
              <>
                <div className="tiles">
                  {isTiempo ? (
                    <div className="tile">
                      <span>Mejor duración</span>
                      <b>
                        {evolucion.resumen.mejorDuracionHistoricaSegundos ??
                          '—'}
                      </b>
                      <small>segundos</small>
                    </div>
                  ) : (
                    <>
                      <div className="tile">
                        <span>Carga máxima</span>
                        <b>
                          {formatKg(evolucion.resumen.cargaMaximaHistoricaKg)}
                        </b>
                        <small>
                          kg ·{' '}
                          {evolucion.resumen.fechaCargaMaxima
                            ? formatFecha(evolucion.resumen.fechaCargaMaxima)
                            : ''}
                        </small>
                      </div>
                      <div className="tile">
                        <span>1RM estimado máx.</span>
                        <b>
                          {formatKg(evolucion.resumen.maximo1RMEstimadoKg)}
                        </b>
                        <small>kg · Epley</small>
                      </div>
                    </>
                  )}
                  <div className="tile">
                    <span>Sesiones</span>
                    <b>{evolucion.resumen.totalSesiones}</b>
                    <small>con este ejercicio</small>
                  </div>
                  <div className="tile">
                    <span>Récords</span>
                    <b>{evolucion.resumen.totalRecords}</b>
                    <small>marcas superadas</small>
                  </div>
                </div>

                {chartPoints.length > 0 ? (
                  <>
                    <EvolutionChart
                      points={chartPoints}
                      unit={isTiempo ? 's' : 'kg'}
                    />
                    <p className="small muted">
                      {isTiempo
                        ? 'Mejor duración registrada por sesión.'
                        : '1RM estimado por sesión con la fórmula de Epley: peso × (1 + reps / 30). Solo se aplican series de hasta 12 repeticiones.'}
                    </p>
                  </>
                ) : (
                  <p className="muted">
                    No hay series de hasta 12 repeticiones que permitan estimar
                    el 1RM.
                  </p>
                )}
              </>
            )}
          </section>

          {evolucion && evolucion.puntos.length > 0 && (
            <section className="panel">
              <h2>Detalle por sesión</h2>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>{isTiempo ? 'Mejor serie' : 'Mejor serie (1RM)'}</th>
                      {!isTiempo && (
                        <>
                          <th>1RM est.</th>
                          <th>Carga máx.</th>
                        </>
                      )}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {[...evolucion.puntos].reverse().map((p) => (
                      <tr key={p.sesionId}>
                        <td>{formatFecha(p.fecha)}</td>
                        {isTiempo ? (
                          <td className="mono">
                            {p.mejorDuracionSegundos ?? '—'} s
                          </td>
                        ) : (
                          <>
                            <td className="mono">
                              {p.mejorSerie
                                ? `${formatKg(p.mejorSerie.pesoKg)} kg × ${p.mejorSerie.repeticiones}`
                                : '—'}
                            </td>
                            <td className="mono">
                              {p.mejor1RMEstimadoKg !== null
                                ? `${formatKg(p.mejor1RMEstimadoKg)} kg`
                                : '—'}
                            </td>
                            <td className="mono">
                              {p.cargaMaximaKg !== null
                                ? `${formatKg(p.cargaMaximaKg)} kg`
                                : '—'}
                            </td>
                          </>
                        )}
                        <td>
                          {p.esRecordPersonal && (
                            <span className="badge pr">Récord</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
