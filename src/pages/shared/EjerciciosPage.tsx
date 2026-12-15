import { useCallback, useEffect, useState } from 'react';
import { ConfirmBanner } from '../../components/ConfirmBanner';
import { ExerciseFormModal } from '../../components/ExerciseFormModal';
import { PageHeader } from '../../components/PageHeader';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { ejerciciosService } from '../../services/ejercicios.service';
import { GRUPOS_MUSCULARES, type Ejercicio } from '../../types/domain';

export function EjerciciosPage() {
  const { isEntrenador } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<Ejercicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [grupo, setGrupo] = useState('');
  const [verBaja, setVerBaja] = useState(false);

  const [modalEj, setModalEj] = useState<Ejercicio | null | undefined>(
    undefined,
  );
  const [confirmBaja, setConfirmBaja] = useState<Ejercicio | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await ejerciciosService.listar({
        q: q.trim() || undefined,
        grupoMuscular: grupo || undefined,
        incluirDadosDeBaja: verBaja,
      });
      setItems(res);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el catálogo de ejercicios.',
      );
    } finally {
      setLoading(false);
    }
  }, [grupo, q, showToast, verBaja]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDarDeBaja = async () => {
    if (!confirmBaja) return;
    setBusy(true);
    try {
      await ejerciciosService.darDeBaja(confirmBaja.id);
      setConfirmBaja(null);
      showToast('Ejercicio dado de baja. El historial no se modifica.');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo dar de baja el ejercicio.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Ejercicios"
        subtitle="Catálogo global compartido por todos los usuarios."
        actions={
          isEntrenador ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => setModalEj(null)}
            >
              Nuevo ejercicio
            </button>
          ) : undefined
        }
      />

      {confirmBaja && (
        <ConfirmBanner
          message={`Se dará de baja "${confirmBaja.nombre}". No se ofrecerá para nuevas rutinas ni como no previsto, pero seguirá visible en el historial. Cualquier entrenador puede darlo de baja.`}
          confirmLabel="Dar de baja"
          danger
          loading={busy}
          onConfirm={() => void handleDarDeBaja()}
          onCancel={() => setConfirmBaja(null)}
        />
      )}

      <section className="panel">
        <div className="row">
          <label className="f" style={{ flex: 1, minWidth: 180 }}>
            <span>Buscar</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nombre del ejercicio"
            />
          </label>
          <label className="f" style={{ minWidth: 170 }}>
            <span>Grupo muscular</span>
            <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
              <option value="">Todos</option>
              {GRUPOS_MUSCULARES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="chk" style={{ paddingBottom: 8 }}>
            <input
              type="checkbox"
              checked={verBaja}
              onChange={(e) => setVerBaja(e.target.checked)}
            />
            Ver dados de baja
          </label>
        </div>

        {loading ? (
          <p className="muted">Cargando catálogo…</p>
        ) : items.length === 0 ? (
          <p className="muted">No hay ejercicios con ese filtro.</p>
        ) : (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Ejercicio</th>
                  <th>Grupo</th>
                  <th>Registro</th>
                  <th>Creador</th>
                  <th>Estado</th>
                  {isEntrenador && <th />}
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <b>{e.nombre}</b>
                      {e.descripcionTecnica && (
                        <div className="small muted">
                          {e.descripcionTecnica}
                        </div>
                      )}
                    </td>
                    <td>{e.grupoMuscular}</td>
                    <td>
                      {e.tipoRegistro === 'PESO_REPS'
                        ? 'Peso y reps'
                        : 'Tiempo'}
                    </td>
                    <td>{e.creadorNombre ?? '—'}</td>
                    <td>
                      <span
                        className={`badge ${e.estado === 'ACTIVO' ? 'ok' : 'bad'}`}
                      >
                        {e.estado === 'ACTIVO' ? 'activo' : 'de baja'}
                      </span>
                    </td>
                    {isEntrenador && (
                      <td>
                        {e.estado === 'ACTIVO' && (
                          <div className="acts">
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() => setModalEj(e)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn sm danger"
                              onClick={() => setConfirmBaja(e)}
                            >
                              Baja
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalEj !== undefined && (
        <ExerciseFormModal
          ejercicio={modalEj}
          onClose={() => setModalEj(undefined)}
          onSaved={(msg) => {
            setModalEj(undefined);
            showToast(msg);
            void loadData();
          }}
        />
      )}
    </>
  );
}
