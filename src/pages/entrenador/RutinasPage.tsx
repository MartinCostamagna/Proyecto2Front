import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AssignRoutineModal,
  type AssignTargetOption,
} from '../../components/AssignRoutineModal';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { RoutineVersionModal } from '../../components/RoutineVersionModal';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { rutinasService } from '../../services/rutinas.service';
import { vinculosService } from '../../services/vinculos.service';
import type { RutinaResumen } from '../../types/domain';

export function RutinasPage() {
  const { user, isAlumno } = useAuth();
  const { showToast } = useToast();

  const [rutinas, setRutinas] = useState<RutinaResumen[]>([]);
  const [targets, setTargets] = useState<AssignTargetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [versionRutinaId, setVersionRutinaId] = useState<string | null>(null);
  const [assignRutinaId, setAssignRutinaId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [ruts, vincs] = await Promise.all([
        rutinasService.listarMias(),
        vinculosService.listar(),
      ]);
      setRutinas(ruts);

      const opts: AssignTargetOption[] = vincs.comoEntrenador
        .filter((v) => v.estado === 'ACTIVO')
        .map((v) => ({ id: v.alumnoId, label: v.alumnoNombre }));
      if (isAlumno && user) {
        opts.unshift({ id: user.id, label: 'Yo (autogestión)' });
      }
      setTargets(opts);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'Error al cargar las rutinas.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAlumno, showToast, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <>
      <PageHeader
        title="Rutinas"
        subtitle="Mientras no tengan asignaciones se editan en el lugar. Desde la primera asignación, cada edición crea una versión nueva."
        actions={
          <Link to="/rutinas/nueva" className="btn primary">
            Nueva rutina
          </Link>
        }
      />

      {loading ? (
        <section className="panel">Cargando rutinas…</section>
      ) : rutinas.length === 0 ? (
        <EmptyState
          title="Todavía no creaste rutinas"
          message="Armá una con días, ejercicios, series y repeticiones objetivo."
          action={
            <Link to="/rutinas/nueva" className="btn primary">
              Nueva rutina
            </Link>
          }
        />
      ) : (
        rutinas.map((r) => (
          <section key={r.id} className="panel">
            <div className="dayhead">
              <div>
                <h2>{r.nombre}</h2>
                <p className="small muted">
                  Versión vigente <b>v{r.versionVigente}</b> de{' '}
                  {r.totalVersiones} · {r.dias.length} día
                  {r.dias.length === 1 ? '' : 's'} · {r.asignacionesActivas}{' '}
                  asignación{r.asignacionesActivas === 1 ? '' : 'es'} activa
                  {r.asignacionesActivas === 1 ? '' : 's'}
                </p>
              </div>
              <div className="acts">
                <Link to={`/rutinas/${r.id}/editar`} className="btn sm">
                  Editar
                </Link>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setVersionRutinaId(r.id)}
                >
                  Versiones
                </button>
                <button
                  type="button"
                  className="btn sm primary"
                  disabled={targets.length === 0}
                  title={
                    targets.length === 0
                      ? 'Necesitás al menos un alumno con vínculo activo o modo autogestión'
                      : undefined
                  }
                  onClick={() => setAssignRutinaId(r.id)}
                >
                  Asignar
                </button>
              </div>
            </div>

            <div className="chips">
              {r.dias.map((d) => (
                <span key={d.id} className="chip">
                  {d.nombre} · {d.detalles.length} ej.
                </span>
              ))}
            </div>
          </section>
        ))
      )}

      {versionRutinaId && (
        <RoutineVersionModal
          rutinaId={versionRutinaId}
          onClose={() => setVersionRutinaId(null)}
        />
      )}

      {assignRutinaId && (
        <AssignRoutineModal
          alumnos={targets}
          rutinas={rutinas}
          defaultRutinaId={assignRutinaId}
          onClose={() => setAssignRutinaId(null)}
          onAssigned={(reemplazo) => {
            setAssignRutinaId(null);
            showToast(
              reemplazo
                ? 'Asignación creada. La asignación anterior se finalizó.'
                : 'Rutina asignada. Toma siempre la versión vigente.',
            );
            void loadData();
          }}
        />
      )}
    </>
  );
}
