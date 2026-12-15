import { useState, type FormEvent } from 'react';
import { ApiError } from '../services/api.client';
import { sesionesService } from '../services/sesiones.service';
import type {
  EjercicioPlanificadoView,
  SerieRegistradaView,
  TipoRegistro,
} from '../types/domain';
import { formatKg, formatPrescripcion } from '../utils/format';

interface SessionExerciseCardProps {
  sesionId: string;
  ejercicioId: string;
  ejercicioNombre: string;
  tipoRegistro: TipoRegistro;
  planificado?: EjercicioPlanificadoView | null;
  series: SerieRegistradaView[];
  onUpdated: () => Promise<void>;
}

export function SessionExerciseCard({
  sesionId,
  ejercicioId,
  ejercicioNombre,
  tipoRegistro,
  planificado,
  series,
  onUpdated,
}: SessionExerciseCardProps) {
  const sorted = [...series].sort((a, b) => a.numeroSerie - b.numeroSerie);
  const last = sorted[sorted.length - 1];

  const [pesoInput, setPesoInput] = useState(() => {
    if (last) return String(last.pesoKg);
    if (planificado?.cargaSugerida !== null && planificado?.cargaSugerida !== undefined) {
      return String(planificado.cargaSugerida);
    }
    return '';
  });
  const [repsInput, setRepsInput] = useState(() => {
    if (last) return String(last.repeticiones);
    if (planificado) return String(planificado.repeticionesObjetivo);
    return '';
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPeso, setEditPeso] = useState('');
  const [editReps, setEditReps] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isTiempo = tipoRegistro === 'TIEMPO';

  const parseInput = (pesoStr: string, repsStr: string) => {
    const reps = Number(repsStr.trim());
    if (!Number.isInteger(reps) || reps <= 0) {
      return {
        err: isTiempo
          ? 'La duración debe ser un entero mayor a cero (segundos).'
          : 'Las repeticiones deben ser un entero mayor a cero.',
      };
    }
    if (isTiempo) {
      return { pesoKg: 0, repeticiones: reps };
    }
    const peso = Number(pesoStr.trim().replace(',', '.'));
    if (pesoStr.trim() === '' || Number.isNaN(peso) || peso < 0) {
      return { err: 'El peso (kg) debe ser un número mayor o igual a 0.' };
    }
    return { pesoKg: peso, repeticiones: reps };
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = parseInput(pesoInput, repsInput);
    if ('err' in parsed) {
      setError(parsed.err ?? 'Datos inválidos.');
      return;
    }
    setBusy(true);
    try {
      await sesionesService.agregarSerie(sesionId, {
        ejercicioId,
        pesoKg: parsed.pesoKg,
        repeticiones: parsed.repeticiones,
      });
      await onUpdated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo registrar la serie.',
      );
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (s: SerieRegistradaView) => {
    setEditingId(s.id);
    setEditPeso(String(s.pesoKg));
    setEditReps(String(s.repeticiones));
    setError('');
  };

  const handleSaveEdit = async (e: FormEvent, serieId: string) => {
    e.preventDefault();
    setError('');
    const parsed = parseInput(editPeso, editReps);
    if ('err' in parsed) {
      setError(parsed.err ?? 'Datos inválidos.');
      return;
    }
    setBusy(true);
    try {
      await sesionesService.editarSerie(sesionId, serieId, {
        pesoKg: parsed.pesoKg,
        repeticiones: parsed.repeticiones,
      });
      setEditingId(null);
      await onUpdated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo editar la serie.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (serieId: string) => {
    setError('');
    setBusy(true);
    try {
      await sesionesService.eliminarSerie(sesionId, serieId);
      await onUpdated();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo quitar la serie.',
      );
    } finally {
      setBusy(false);
    }
  };

  const goalReached = planificado && sorted.length >= planificado.seriesObjetivo;

  return (
    <section className="panel">
      <div className="dayhead">
        <div>
          <h3>
            {ejercicioNombre}{' '}
            {!planificado && <span className="badge warn">No previsto</span>}
          </h3>
          <p className="small muted mono">
            {planificado
              ? formatPrescripcion({
                  series: planificado.seriesObjetivo,
                  repeticionesObjetivo: planificado.repeticionesObjetivo,
                  tipoRegistro,
                  rpe: planificado.rpe,
                  cargaSugerida: planificado.cargaSugerida,
                })
              : 'Sin objetivo'}
          </p>
        </div>
        <span className={`badge ${goalReached ? 'ok' : ''}`}>
          {sorted.length}
          {planificado ? ` / ${planificado.seriesObjetivo}` : ''} series
        </span>
      </div>

      {sorted.length > 0 && (
        <ul className="sets">
          {sorted.map((s) =>
            editingId === s.id ? (
              <li key={s.id}>
                <span className="n">{s.numeroSerie}</span>
                <form onSubmit={(e) => void handleSaveEdit(e, s.id)}>
                  {!isTiempo && (
                    <label className="f">
                      <span>Peso (kg)</span>
                      <input
                        inputMode="decimal"
                        value={editPeso}
                        onChange={(e) => setEditPeso(e.target.value)}
                      />
                    </label>
                  )}
                  <label className="f">
                    <span>{isTiempo ? 'Duración (s)' : 'Repeticiones'}</span>
                    <input
                      inputMode="numeric"
                      value={editReps}
                      onChange={(e) => setEditReps(e.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn primary sm"
                    disabled={busy}
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={busy}
                    onClick={() => setEditingId(null)}
                  >
                    Cancelar
                  </button>
                </form>
              </li>
            ) : (
              <li key={s.id}>
                <span className="n">{s.numeroSerie}</span>
                <span className="v">
                  {isTiempo
                    ? `${s.repeticiones} s`
                    : `${formatKg(s.pesoKg)} kg × ${s.repeticiones}`}
                </span>
                <button
                  type="button"
                  className="btn ghost sm"
                  disabled={busy}
                  onClick={() => startEdit(s)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="btn ghost sm danger"
                  disabled={busy}
                  onClick={() => void handleDelete(s.id)}
                >
                  Quitar
                </button>
              </li>
            ),
          )}
        </ul>
      )}

      <form
        className="addset"
        onSubmit={(e) => void handleAdd(e)}
        autoComplete="off"
      >
        {!isTiempo && (
          <label className="f">
            <span>Peso (kg)</span>
            <input
              inputMode="decimal"
              value={pesoInput}
              onChange={(e) => setPesoInput(e.target.value)}
            />
          </label>
        )}
        <label className="f">
          <span>{isTiempo ? 'Duración (s)' : 'Repeticiones'}</span>
          <input
            inputMode="numeric"
            value={repsInput}
            onChange={(e) => setRepsInput(e.target.value)}
          />
        </label>
        <button type="submit" className="btn primary" disabled={busy}>
          Agregar serie {sorted.length + 1}
        </button>
      </form>

      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
