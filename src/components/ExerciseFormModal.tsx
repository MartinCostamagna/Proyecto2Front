import { useState, type FormEvent } from 'react';
import { ApiError } from '../services/api.client';
import { ejerciciosService } from '../services/ejercicios.service';
import {
  GRUPOS_MUSCULARES,
  type Ejercicio,
  type TipoRegistro,
} from '../types/domain';
import { Modal } from './Modal';

interface ExerciseFormModalProps {
  ejercicio?: Ejercicio | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function ExerciseFormModal({
  ejercicio,
  onClose,
  onSaved,
}: ExerciseFormModalProps) {
  const [nombre, setNombre] = useState(ejercicio?.nombre ?? '');
  const [grupoMuscular, setGrupoMuscular] = useState(
    ejercicio?.grupoMuscular ?? '',
  );
  const [tipoRegistro, setTipoRegistro] = useState<TipoRegistro>(
    ejercicio?.tipoRegistro ?? 'PESO_REPS',
  );
  const [descripcionTecnica, setDescripcionTecnica] = useState(
    ejercicio?.descripcionTecnica ?? '',
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const inUse = Boolean(ejercicio?.enUso);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!nombre.trim()) {
      setError('El nombre del ejercicio es obligatorio.');
      return;
    }
    if (!grupoMuscular) {
      setError('Elegí el grupo muscular principal.');
      return;
    }

    setSaving(true);
    try {
      if (ejercicio) {
        await ejerciciosService.editar(ejercicio.id, {
          nombre: nombre.trim(),
          grupoMuscular,
          descripcionTecnica: descripcionTecnica.trim() || null,
          ...(inUse ? {} : { tipoRegistro }),
        });
        onSaved('Ejercicio actualizado.');
      } else {
        await ejerciciosService.crear({
          nombre: nombre.trim(),
          grupoMuscular,
          descripcionTecnica: descripcionTecnica.trim() || null,
          tipoRegistro,
        });
        onSaved('Ejercicio agregado al catálogo.');
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo guardar el ejercicio.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={ejercicio ? 'Editar ejercicio' : 'Nuevo ejercicio'}
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div className="formgrid">
          <label className="f">
            <span>Nombre</span>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              autoFocus
            />
          </label>
          <label className="f">
            <span>Grupo muscular principal</span>
            <select
              value={grupoMuscular}
              onChange={(e) => setGrupoMuscular(e.target.value)}
            >
              <option value="">Elegir…</option>
              {GRUPOS_MUSCULARES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            <span>Tipo de registro</span>
            <select
              value={tipoRegistro}
              disabled={inUse}
              onChange={(e) => setTipoRegistro(e.target.value as TipoRegistro)}
            >
              <option value="PESO_REPS">Peso y repeticiones</option>
              <option value="TIEMPO">Tiempo</option>
            </select>
          </label>
        </div>

        {inUse && (
          <p className="small muted" style={{ marginTop: 8 }}>
            El tipo de registro no se puede cambiar porque el ejercicio ya tiene
            rutinas o series asociadas.
          </p>
        )}

        <label className="f" style={{ marginTop: 12 }}>
          <span>Descripción técnica (opcional)</span>
          <textarea
            value={descripcionTecnica}
            onChange={(e) => setDescripcionTecnica(e.target.value)}
          />
        </label>

        {error && (
          <p className="err" role="alert" style={{ marginTop: 8 }}>
            {error}
          </p>
        )}

        <div className="acts" style={{ marginTop: 14 }}>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving
              ? 'Guardando…'
              : ejercicio
                ? 'Guardar cambios'
                : 'Crear ejercicio'}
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
