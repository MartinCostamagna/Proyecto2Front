import { useState, type FormEvent } from 'react';
import { ApiError } from '../services/api.client';
import { asignacionesService } from '../services/vinculos.service';
import type { RutinaResumen } from '../types/domain';
import { todayIsoDate } from '../utils/format';
import { Modal } from './Modal';

export interface AssignTargetOption {
  id: string;
  label: string;
}

interface AssignRoutineModalProps {
  alumnos: AssignTargetOption[];
  rutinas: RutinaResumen[];
  defaultAlumnoId?: string;
  defaultRutinaId?: string;
  onClose: () => void;
  onAssigned: (reemplazoAnterior: boolean) => void;
}

export function AssignRoutineModal({
  alumnos,
  rutinas,
  defaultAlumnoId,
  defaultRutinaId,
  onClose,
  onAssigned,
}: AssignRoutineModalProps) {
  const [alumnoId, setAlumnoId] = useState(
    defaultAlumnoId || alumnos[0]?.id || '',
  );
  const [rutinaId, setRutinaId] = useState(
    defaultRutinaId || rutinas[0]?.id || '',
  );
  const [fechaInicio, setFechaInicio] = useState(todayIsoDate());
  const [fechaFin, setFechaFin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!alumnoId) {
      setError('Seleccioná un alumno.');
      return;
    }
    if (!rutinaId) {
      setError('Primero creá una rutina para poder asignarla.');
      return;
    }
    if (!fechaInicio) {
      setError('Indicá la fecha de inicio.');
      return;
    }
    if (fechaFin && fechaFin < fechaInicio) {
      setError('La fecha de fin no puede ser anterior al inicio.');
      return;
    }

    setSaving(true);
    try {
      const res = await asignacionesService.asignar({
        alumnoId,
        rutinaId,
        fechaInicio,
        fechaFin: fechaFin || null,
      });
      onAssigned(res.reemplazoAnterior);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo asignar la rutina.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Asignar rutina" onClose={onClose}>
      <form
        className="formgrid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
      >
        <label className="f">
          <span>Alumno</span>
          <select
            value={alumnoId}
            onChange={(e) => setAlumnoId(e.target.value)}
          >
            {alumnos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <label className="f">
          <span>Rutina</span>
          <select
            value={rutinaId}
            onChange={(e) => setRutinaId(e.target.value)}
          >
            {rutinas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre} (v{r.versionVigente})
              </option>
            ))}
          </select>
        </label>

        <label className="f">
          <span>Inicio</span>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
          />
        </label>

        <label className="f">
          <span>Fin (opcional)</span>
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
          />
        </label>

        <p className="small muted" style={{ gridColumn: '1 / -1' }}>
          La asignación toma siempre la versión vigente. Si el alumno ya tenía
          una rutina activa, esa asignación se finaliza automáticamente.
        </p>

        {error && (
          <p className="err" role="alert" style={{ gridColumn: '1 / -1' }}>
            {error}
          </p>
        )}

        <div className="acts" style={{ gridColumn: '1 / -1' }}>
          <button
            type="submit"
            className="btn primary"
            disabled={saving || rutinas.length === 0 || alumnos.length === 0}
          >
            {saving ? 'Asignando…' : 'Asignar'}
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={saving}
            onClick={onClose}
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
