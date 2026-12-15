import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/PageHeader';
import { useToast } from '../../context/toast-context';
import { ApiError } from '../../services/api.client';
import { ejerciciosService } from '../../services/ejercicios.service';
import { rutinasService } from '../../services/rutinas.service';
import type { Ejercicio } from '../../types/domain';

interface DraftDetalle {
  ejercicioId: string;
  series: string;
  repeticionesObjetivo: string;
  rpe: string;
  cargaSugerida: string;
}

interface DraftDia {
  nombre: string;
  detalles: DraftDetalle[];
}

function emptyDetalle(): DraftDetalle {
  return {
    ejercicioId: '',
    series: '3',
    repeticionesObjetivo: '10',
    rpe: '',
    cargaSugerida: '',
  };
}

export function RutinaEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [nombre, setNombre] = useState('');
  const [dias, setDias] = useState<DraftDia[]>([
    { nombre: 'Día A', detalles: [emptyDetalle()] },
  ]);
  const [yaFueAsignada, setYaFueAsignada] = useState(false);
  const [catalogo, setCatalogo] = useState<Ejercicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const ejs = await ejerciciosService.listar({
          incluirDadosDeBaja: true,
        });
        if (!active) return;
        setCatalogo(ejs);

        if (id) {
          const rut = await rutinasService.obtener(id);
          if (!active) return;
          setNombre(rut.nombre);
          setYaFueAsignada(rut.yaFueAsignada);
          setDias(
            rut.dias.map((d) => ({
              nombre: d.nombre,
              detalles: d.detalles.map((det) => ({
                ejercicioId: det.ejercicioId,
                series: String(det.series),
                repeticionesObjetivo: String(det.repeticionesObjetivo),
                rpe: det.rpe === null ? '' : String(det.rpe),
                cargaSugerida:
                  det.cargaSugerida === null ? '' : String(det.cargaSugerida),
              })),
            })),
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar la rutina.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  const updateDia = (idx: number, updater: (d: DraftDia) => DraftDia) => {
    setDias((prev) => prev.map((d, i) => (i === idx ? updater(d) : d)));
  };

  const moveDia = (i: number, j: number) => {
    setDias((prev) => {
      const next = [...prev];
      const temp = next[i];
      next[i] = next[j];
      next[j] = temp;
      return next;
    });
  };

  const moveDetalle = (dayIdx: number, i: number, j: number) => {
    updateDia(dayIdx, (d) => {
      const dets = [...d.detalles];
      const temp = dets[i];
      dets[i] = dets[j];
      dets[j] = temp;
      return { ...d, detalles: dets };
    });
  };

  const handleSave = async () => {
    setError('');
    const nombreTrim = nombre.trim();
    if (!nombreTrim) {
      setError('La rutina necesita un nombre.');
      window.scrollTo(0, 0);
      return;
    }
    if (dias.length === 0) {
      setError('La rutina debe tener al menos un día.');
      window.scrollTo(0, 0);
      return;
    }

    const payloadDias = [];
    for (let i = 0; i < dias.length; i++) {
      const d = dias[i];
      const dn = d.nombre.trim();
      const label = `Día ${i + 1}`;
      if (!dn) {
        setError(`${label}: falta el nombre del día.`);
        window.scrollTo(0, 0);
        return;
      }
      if (d.detalles.length === 0) {
        setError(`${label}: cada día necesita al menos un ejercicio.`);
        window.scrollTo(0, 0);
        return;
      }

      const payloadDetalles = [];
      for (let k = 0; k < d.detalles.length; k++) {
        const det = d.detalles[k];
        const where = `${label}, ejercicio ${k + 1}`;
        const ej = catalogo.find((e) => e.id === det.ejercicioId);
        if (!ej) {
          setError(`${where}: elegí un ejercicio.`);
          window.scrollTo(0, 0);
          return;
        }
        if (ej.estado !== 'ACTIVO') {
          setError(
            `${where}: "${ej.nombre}" fue dado de baja. Reemplazalo por un ejercicio activo.`,
          );
          window.scrollTo(0, 0);
          return;
        }

        const series = Number(det.series.trim());
        const reps = Number(det.repeticionesObjetivo.trim());
        if (!Number.isInteger(series) || series <= 0) {
          setError(`${where}: las series deben ser un entero mayor a cero.`);
          window.scrollTo(0, 0);
          return;
        }
        if (!Number.isInteger(reps) || reps <= 0) {
          setError(
            `${where}: ${ej.tipoRegistro === 'TIEMPO' ? 'la duración objetivo' : 'las repeticiones objetivo'} debe ser un entero mayor a cero.`,
          );
          window.scrollTo(0, 0);
          return;
        }

        let rpe: number | null = null;
        if (det.rpe.trim() !== '') {
          rpe = Number(det.rpe.trim().replace(',', '.'));
          if (Number.isNaN(rpe) || rpe < 1 || rpe > 10) {
            setError(`${where}: el RPE debe estar entre 1 y 10.`);
            window.scrollTo(0, 0);
            return;
          }
        }

        let cargaSugerida: number | null = null;
        if (det.cargaSugerida.trim() !== '') {
          cargaSugerida = Number(det.cargaSugerida.trim().replace(',', '.'));
          if (Number.isNaN(cargaSugerida) || cargaSugerida < 0) {
            setError(`${where}: la carga sugerida no puede ser negativa.`);
            window.scrollTo(0, 0);
            return;
          }
        }

        payloadDetalles.push({
          ejercicioId: ej.id,
          orden: k + 1,
          series,
          repeticionesObjetivo: reps,
          rpe,
          cargaSugerida,
        });
      }

      payloadDias.push({
        nombre: dn,
        orden: i + 1,
        detalles: payloadDetalles,
      });
    }

    setSaving(true);
    try {
      if (id) {
        const res = await rutinasService.editar(id, {
          nombre: nombreTrim,
          dias: payloadDias,
        });
        showToast(
          res.versionCreada
            ? `Versión ${res.versionVigente} creada y vigente para las asignaciones activas.`
            : 'Cambios guardados en la versión actual.',
        );
      } else {
        await rutinasService.crear({ nombre: nombreTrim, dias: payloadDias });
        showToast('Rutina creada (versión 1).');
      }
      navigate('/rutinas');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar la rutina.',
      );
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <PageHeader title={isEdit ? 'Editar rutina' : 'Nueva rutina'} />
        <section className="panel">Cargando editor…</section>
      </>
    );
  }

  const subtitle = isEdit
    ? yaFueAsignada
      ? 'Esta rutina ya fue asignada: al guardar se crea una versión nueva y las asignaciones activas la adoptan.'
      : 'Todavía no tiene asignaciones: se edita la versión actual sin crear una nueva.'
    : 'Se crea la versión 1.';

  return (
    <>
      <PageHeader
        title={isEdit ? 'Editar rutina' : 'Nueva rutina'}
        subtitle={subtitle}
      />

      {error && (
        <div className="banner bad" role="alert">
          <p>{error}</p>
        </div>
      )}

      <section className="panel">
        <label className="f">
          <span>Nombre de la rutina</span>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
      </section>

      {dias.map((d, i) => (
        <section key={i} className="ed-day">
          <div className="row">
            <label className="f" style={{ flex: 1, minWidth: 200 }}>
              <span>Día {i + 1}: nombre</span>
              <input
                value={d.nombre}
                onChange={(e) =>
                  updateDia(i, (cur) => ({ ...cur, nombre: e.target.value }))
                }
              />
            </label>
            <div className="acts">
              <button
                type="button"
                className="btn sm"
                disabled={i === 0}
                onClick={() => moveDia(i, i - 1)}
                aria-label="Subir día"
              >
                ↑
              </button>
              <button
                type="button"
                className="btn sm"
                disabled={i === dias.length - 1}
                onClick={() => moveDia(i, i + 1)}
                aria-label="Bajar día"
              >
                ↓
              </button>
              <button
                type="button"
                className="btn sm danger"
                onClick={() =>
                  setDias((prev) => prev.filter((_, idx) => idx !== i))
                }
              >
                Quitar día
              </button>
            </div>
          </div>

          {d.detalles.map((det, k) => {
            const selectedEj = catalogo.find((e) => e.id === det.ejercicioId);
            const isTiempo = selectedEj?.tipoRegistro === 'TIEMPO';
            const options = catalogo.filter(
              (e) => e.estado === 'ACTIVO' || e.id === det.ejercicioId,
            );

            return (
              <div key={k} className="ed-ex">
                <label className="f">
                  <span>Ejercicio {k + 1}</span>
                  <select
                    value={det.ejercicioId}
                    onChange={(e) =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.map((item, idx) =>
                          idx === k
                            ? { ...item, ejercicioId: e.target.value }
                            : item,
                        ),
                      }))
                    }
                  >
                    <option value="">Elegir ejercicio…</option>
                    {options.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nombre} · {e.grupoMuscular}
                        {e.estado === 'ACTIVO' ? '' : ' (de baja)'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="f">
                  <span>Series</span>
                  <input
                    inputMode="numeric"
                    value={det.series}
                    onChange={(e) =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.map((item, idx) =>
                          idx === k
                            ? { ...item, series: e.target.value }
                            : item,
                        ),
                      }))
                    }
                  />
                </label>

                <label className="f">
                  <span>{isTiempo ? 'Duración (s)' : 'Reps objetivo'}</span>
                  <input
                    inputMode="numeric"
                    value={det.repeticionesObjetivo}
                    onChange={(e) =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.map((item, idx) =>
                          idx === k
                            ? { ...item, repeticionesObjetivo: e.target.value }
                            : item,
                        ),
                      }))
                    }
                  />
                </label>

                <label className="f">
                  <span>RPE (1-10)</span>
                  <input
                    inputMode="decimal"
                    placeholder="opc."
                    value={det.rpe}
                    onChange={(e) =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.map((item, idx) =>
                          idx === k ? { ...item, rpe: e.target.value } : item,
                        ),
                      }))
                    }
                  />
                </label>

                <label className="f">
                  <span>Carga sug. (kg)</span>
                  <input
                    inputMode="decimal"
                    placeholder="opc."
                    value={det.cargaSugerida}
                    onChange={(e) =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.map((item, idx) =>
                          idx === k
                            ? { ...item, cargaSugerida: e.target.value }
                            : item,
                        ),
                      }))
                    }
                  />
                </label>

                <div className="ctl">
                  <button
                    type="button"
                    className="btn sm"
                    disabled={k === 0}
                    onClick={() => moveDetalle(i, k, k - 1)}
                    aria-label="Subir ejercicio"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn sm"
                    disabled={k === d.detalles.length - 1}
                    onClick={() => moveDetalle(i, k, k + 1)}
                    aria-label="Bajar ejercicio"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn sm danger"
                    onClick={() =>
                      updateDia(i, (cur) => ({
                        ...cur,
                        detalles: cur.detalles.filter((_, idx) => idx !== k),
                      }))
                    }
                    aria-label="Quitar ejercicio"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}

          <div>
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                updateDia(i, (cur) => ({
                  ...cur,
                  detalles: [...cur.detalles, emptyDetalle()],
                }))
              }
            >
              Agregar ejercicio
            </button>
          </div>
        </section>
      ))}

      <div className="row">
        <button
          type="button"
          className="btn"
          onClick={() =>
            setDias((prev) => [
              ...prev,
              {
                nombre: `Día ${String.fromCharCode(65 + prev.length)}`,
                detalles: [emptyDetalle()],
              },
            ])
          }
        >
          Agregar día
        </button>
        <span style={{ flex: 1 }} />
        <Link to="/rutinas" className="btn ghost">
          Cancelar
        </Link>
        <button
          type="button"
          className="btn primary"
          disabled={saving}
          onClick={() => void handleSave()}
        >
          {saving ? 'Guardando…' : 'Guardar rutina'}
        </button>
      </div>
    </>
  );
}
