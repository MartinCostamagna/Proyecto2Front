import { useEffect, useState } from 'react';
import { ApiError } from '../services/api.client';
import { rutinasService } from '../services/rutinas.service';
import type { HistorialVersionesResponse } from '../types/domain';
import { formatFecha, formatPrescripcion } from '../utils/format';
import { Modal } from './Modal';

interface RoutineVersionModalProps {
  rutinaId: string;
  onClose: () => void;
}

export function RoutineVersionModal({
  rutinaId,
  onClose,
}: RoutineVersionModalProps) {
  const [data, setData] = useState<HistorialVersionesResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    rutinasService
      .historialVersiones(rutinaId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar el historial de versiones.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rutinaId]);

  return (
    <Modal
      title={
        data ? `Versiones de ${data.rutinaNombre}` : 'Historial de versiones'
      }
      onClose={onClose}
    >
      {loading && <p className="muted">Cargando versiones…</p>}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {data && (
        <>
          <p className="small muted">
            Las versiones históricas son de solo lectura. La versión vigente es
            la que adoptan las asignaciones activas.
          </p>
          {data.versiones.map((v) => (
            <details
              key={v.id}
              open={v.estado === 'VIGENTE'}
              className="panel"
              style={{ padding: '12px 14px' }}
            >
              <summary style={{ cursor: 'pointer' }}>
                <b>Versión {v.numeroVersion}</b>{' '}
                <span
                  className={`badge ${v.estado === 'VIGENTE' ? 'ok' : ''}`}
                >
                  {v.estado === 'VIGENTE' ? 'vigente' : 'histórica'}
                </span>{' '}
                <span className="small muted">
                  · {formatFecha(v.fechaCreacion)} · {v.creadorNombre}
                </span>
              </summary>
              {v.dias.map((d) => (
                <div key={d.id} style={{ marginTop: 10 }}>
                  <b>{d.nombre}</b>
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
              ))}
            </details>
          ))}
        </>
      )}
    </Modal>
  );
}
