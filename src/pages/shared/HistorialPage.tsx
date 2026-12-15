import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import {
  StudentSelector,
  type SubjectOption,
} from '../../components/StudentSelector';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { sesionesService } from '../../services/sesiones.service';
import { vinculosService } from '../../services/vinculos.service';
import type { SesionHistorialItem } from '../../types/domain';
import { formatFecha, formatKg } from '../../utils/format';

export function HistorialPage() {
  const { user, isAlumno, isEntrenador } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [sesiones, setSesiones] = useState<SesionHistorialItem[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);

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
      const paramAlumno = searchParams.get('alumnoId');
      const initial =
        opts.find((o) => o.id === paramAlumno)?.id ?? opts[0]?.id ?? '';
      setSelectedId(initial);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Error al cargar alumnos vinculados.',
      );
    } finally {
      setLoadingSubjects(false);
    }
  }, [isAlumno, isEntrenador, searchParams, showToast, user]);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    if (!selectedId) {
      setSesiones([]);
      return;
    }
    let active = true;
    setLoadingSessions(true);
    const param = user && selectedId === user.id ? undefined : selectedId;
    sesionesService
      .historial(param)
      .then((res) => {
        if (active) setSesiones(res);
      })
      .catch((err) => {
        if (active) {
          showToast(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar el historial.',
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, showToast, user]);

  if (loadingSubjects) {
    return (
      <>
        <PageHeader title="Historial" />
        <section className="panel">Cargando historial…</section>
      </>
    );
  }

  if (subjects.length === 0) {
    return (
      <>
        <PageHeader title="Historial" />
        <EmptyState
          title="Sin alumnos para consultar"
          message="Cuando un alumno acepte tu vínculo vas a ver acá sus sesiones."
          action={
            <Link to="/vinculos" className="btn primary">
              Ir a vínculos
            </Link>
          }
        />
      </>
    );
  }

  const currentSubject = subjects.find((s) => s.id === selectedId);

  return (
    <>
      <PageHeader
        title="Historial"
        subtitle={
          currentSubject
            ? `Sesiones de ${currentSubject.label}, de la más reciente a la más antigua.`
            : undefined
        }
      />

      <StudentSelector
        subjects={subjects}
        selectedId={selectedId}
        onChange={(id) => {
          setSelectedId(id);
          setSearchParams(user && id === user.id ? {} : { alumnoId: id });
        }}
      />

      {loadingSessions ? (
        <section className="panel">Cargando sesiones…</section>
      ) : sesiones.length === 0 ? (
        <EmptyState
          title="Sin sesiones todavía"
          message="Las sesiones registradas aparecen acá."
        />
      ) : (
        <section className="panel">
          <ul className="list">
            {sesiones.map((s) => (
              <li key={s.id}>
                <div>
                  <b>{formatFecha(s.fechaInicio)}</b> · {s.diaNombre}
                  <div className="small muted">
                    {s.rutinaNombre} v{s.numeroVersion} · {s.totalSeries} series
                    · <span className="mono">{formatKg(s.volumenTotalKg)}</span>{' '}
                    kg de volumen
                  </div>
                </div>
                <div className="acts">
                  {s.estado === 'EN_CURSO' && (
                    <span className="badge warn">en curso</span>
                  )}
                  {s.cantidadNoPrevistos > 0 && (
                    <span className="badge warn">
                      {s.cantidadNoPrevistos} no previsto
                      {s.cantidadNoPrevistos > 1 ? 's' : ''}
                    </span>
                  )}
                  <Link to={`/historial/${s.id}`} className="btn sm">
                    Ver detalle
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
