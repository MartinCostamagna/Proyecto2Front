import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmBanner } from '../../components/ConfirmBanner';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { RoutineVersionModal } from '../../components/RoutineVersionModal';
import { SessionExerciseCard } from '../../components/SessionExerciseCard';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { ejerciciosService } from '../../services/ejercicios.service';
import { sesionesService } from '../../services/sesiones.service';
import { asignacionesService } from '../../services/vinculos.service';
import type {
  AsignacionActivaResponse,
  Ejercicio,
  SesionEnCursoView,
} from '../../types/domain';
import {
  formatFecha,
  formatHora,
  formatPrescripcion,
} from '../../utils/format';

export function EntrenarPage() {
  const { isEntrenador, refreshActiveSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [sesion, setSesion] = useState<SesionEnCursoView | null>(null);
  const [activa, setActiva] = useState<AsignacionActivaResponse['activa']>(
    null,
  );
  const [catalogo, setCatalogo] = useState<Ejercicio[]>([]);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [selectedExtra, setSelectedExtra] = useState('');
  const [showVersionsRutinaId, setShowVersionsRutinaId] = useState<
    string | null
  >(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const enCursoRes = await sesionesService.obtenerEnCurso();
      if (enCursoRes.sesion) {
        setSesion(enCursoRes.sesion);
        setActiva(null);
        const ejs = await ejerciciosService.listar();
        setCatalogo(ejs);
      } else {
        setSesion(null);
        const asigRes = await asignacionesService.obtenerActiva();
        setActiva(asigRes.activa);
      }
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Error al cargar el entrenamiento.',
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleStart = async (diaRutinaId: string) => {
    setBusy(true);
    try {
      await sesionesService.iniciar(diaRutinaId);
      setExtraIds([]);
      setConfirmFinish(false);
      await loadData();
      await refreshActiveSession();
      showToast('Sesión iniciada. Se copió la prescripción del día.');
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo iniciar la sesión.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    if (!sesion) return;
    setBusy(true);
    try {
      await sesionesService.finalizar(sesion.id);
      setConfirmFinish(false);
      setExtraIds([]);
      await refreshActiveSession();
      showToast('Sesión finalizada. Ya forma parte de tu historial.');
      navigate(`/historial/${sesion.id}`);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo finalizar la sesión.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Entrenar" />
        <section className="panel">Cargando entrenamiento…</section>
      </>
    );
  }

  if (sesion) {
    const planIds = new Set(sesion.planificados.map((p) => p.ejercicioId));
    const seriesExtraIds = sesion.series
      .map((s) => s.ejercicioId)
      .filter((id) => !planIds.has(id));
    const allExtras = Array.from(
      new Set([
        ...seriesExtraIds,
        ...extraIds.filter((id) => !planIds.has(id)),
      ]),
    );

    const totalPlanSeries = sesion.planificados.reduce(
      (acc, p) => acc + p.seriesObjetivo,
      0,
    );
    const donePlanSeries = sesion.planificados.reduce((acc, p) => {
      const count = sesion.series.filter(
        (s) => s.ejercicioId === p.ejercicioId,
      ).length;
      return acc + Math.min(p.seriesObjetivo, count);
    }, 0);
    const pct = totalPlanSeries
      ? Math.round((donePlanSeries / totalPlanSeries) * 100)
      : 0;

    const availExtras = catalogo.filter(
      (e) =>
        e.estado === 'ACTIVO' &&
        !planIds.has(e.id) &&
        !allExtras.includes(e.id),
    );
    const activeExtraSelection =
      availExtras.find((e) => e.id === selectedExtra)?.id ??
      availExtras[0]?.id ??
      '';

    return (
      <>
        <PageHeader
          title={sesion.diaNombre}
          subtitle={`Sesión en curso desde las ${formatHora(sesion.fechaInicio)} · ${sesion.rutinaNombre} v${sesion.numeroVersion}`}
          actions={
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => setConfirmFinish(true)}
            >
              Finalizar sesión
            </button>
          }
        />

        {confirmFinish && (
          <ConfirmBanner
            message="Al finalizar, la sesión queda como registro definitivo e inmutable: no se podrán editar, agregar ni quitar series. ¿Finalizar ahora?"
            confirmLabel="Sí, finalizar"
            loading={busy}
            onConfirm={() => void handleFinish()}
            onCancel={() => setConfirmFinish(false)}
          />
        )}

        <section className="panel">
          <div className="dayhead">
            <b>Series del plan</b>
            <span className="mono small">
              {donePlanSeries} / {totalPlanSeries}
            </span>
          </div>
          <div className="prog">
            <i style={{ width: `${pct}%` }} />
          </div>
        </section>

        {sesion.planificados.map((p) => (
          <SessionExerciseCard
            key={p.ejercicioId}
            sesionId={sesion.id}
            ejercicioId={p.ejercicioId}
            ejercicioNombre={p.ejercicioNombre}
            tipoRegistro={p.ejercicioTipoRegistro}
            planificado={p}
            series={sesion.series.filter(
              (s) => s.ejercicioId === p.ejercicioId,
            )}
            onUpdated={loadData}
          />
        ))}

        {allExtras.map((ejId) => {
          const fromCat = catalogo.find((c) => c.id === ejId);
          const fromSeries = sesion.series.find((s) => s.ejercicioId === ejId);
          return (
            <SessionExerciseCard
              key={ejId}
              sesionId={sesion.id}
              ejercicioId={ejId}
              ejercicioNombre={
                fromCat?.nombre ?? fromSeries?.ejercicioNombre ?? 'Ejercicio'
              }
              tipoRegistro={
                fromCat?.tipoRegistro ??
                fromSeries?.ejercicioTipoRegistro ??
                'PESO_REPS'
              }
              planificado={null}
              series={sesion.series.filter((s) => s.ejercicioId === ejId)}
              onUpdated={loadData}
            />
          );
        })}

        <section className="panel">
          <h3>Ejercicio no previsto</h3>
          <p className="small muted">
            Sumá cualquier ejercicio activo del catálogo. No modifica tu rutina.
          </p>
          {availExtras.length > 0 ? (
            <div className="row">
              <label className="f" style={{ flex: 1, minWidth: 200 }}>
                <span>Ejercicio</span>
                <select
                  value={activeExtraSelection}
                  onChange={(e) => setSelectedExtra(e.target.value)}
                >
                  {availExtras.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre} · {e.grupoMuscular}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (activeExtraSelection) {
                    setExtraIds((prev) => [...prev, activeExtraSelection]);
                  }
                }}
              >
                Agregar
              </button>
            </div>
          ) : (
            <p className="small muted">
              No hay más ejercicios activos disponibles para agregar.
            </p>
          )}
        </section>
      </>
    );
  }

  if (!activa) {
    return (
      <>
        <PageHeader title="Entrenar" />
        <EmptyState
          title="Todavía no tenés una rutina activa"
          message={
            isEntrenador
              ? 'Un entrenador vinculado puede asignarte una rutina, o podés asignarte una propia.'
              : 'Un entrenador vinculado puede asignarte una rutina.'
          }
          action={
            isEntrenador ? (
              <Link to="/rutinas" className="btn primary">
                Ir a mis rutinas
              </Link>
            ) : undefined
          }
        />
      </>
    );
  }

  const { asignacion, rutina, puedeVerVersiones } = activa;

  return (
    <>
      <PageHeader
        title="Entrenar"
        subtitle="Elegí el día que vas a entrenar. No hay calendario fijo."
      />

      <section className="panel">
        <div className="dayhead">
          <div>
            <h2>{rutina.nombre}</h2>
            <p className="small muted">
              Versión vigente <b>v{rutina.versionVigente.numeroVersion}</b> ·
              asignada por {asignacion.asignadorNombre} · desde{' '}
              {formatFecha(asignacion.fechaInicio)}
              {asignacion.fechaFin
                ? ` hasta ${formatFecha(asignacion.fechaFin)}`
                : ''}
            </p>
          </div>
          {puedeVerVersiones && (
            <button
              type="button"
              className="btn sm"
              onClick={() => setShowVersionsRutinaId(rutina.id)}
            >
              Historial de versiones
            </button>
          )}
        </div>
      </section>

      <div className="grid2">
        {rutina.versionVigente.dias.map((d) => (
          <section key={d.id} className="panel">
            <h3>{d.nombre}</h3>
            <div>
              {d.detalles.map((det, idx) => (
                <div key={det.id ?? idx} className="ex-line">
                  <span>{det.ejercicioNombre ?? 'Ejercicio'}</span>
                  <span className="mono muted">
                    {formatPrescripcion({
                      series: det.series,
                      repeticionesObjetivo: det.repeticionesObjetivo,
                      tipoRegistro: det.ejercicioTipoRegistro,
                      rpe: det.rpe,
                      cargaSugerida: det.cargaSugerida,
                    })}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => void handleStart(d.id)}
            >
              Iniciar sesión
            </button>
          </section>
        ))}
      </div>

      {showVersionsRutinaId && (
        <RoutineVersionModal
          rutinaId={showVersionsRutinaId}
          onClose={() => setShowVersionsRutinaId(null)}
        />
      )}
    </>
  );
}
