import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { PageHeader } from '../../components/PageHeader';
import { ApiError } from '../../services/api.client';
import { sesionesService } from '../../services/sesiones.service';
import type { SesionDetalleResponse } from '../../types/domain';
import {
  formatFecha,
  formatHora,
  formatKg,
  formatPrescripcion,
} from '../../utils/format';

export function SesionDetallePage() {
  const { id } = useParams<{ id: string }>();
  const [detalle, setDetalle] = useState<SesionDetalleResponse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    sesionesService
      .detalle(id)
      .then((res) => {
        if (active) setDetalle(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar el detalle de la sesión.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <>
        <PageHeader title="Detalle de sesión" />
        <section className="panel">Cargando detalle…</section>
      </>
    );
  }

  if (error || !detalle) {
    return (
      <>
        <PageHeader
          title="Detalle de sesión"
          actions={
            <Link to="/historial" className="btn">
              Volver al historial
            </Link>
          }
        />
        <EmptyState
          title="No disponible"
          message={error || 'Sesión no encontrada.'}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={detalle.diaNombre}
        subtitle={`${formatFecha(detalle.fechaInicio)} · ${formatHora(detalle.fechaInicio)}${
          detalle.fechaFin ? ` a ${formatHora(detalle.fechaFin)}` : ''
        } · ${detalle.alumnoNombre}`}
        actions={
          <Link to="/historial" className="btn">
            Volver al historial
          </Link>
        }
      />

      <div className="tiles">
        <div className="tile">
          <span>Series del plan</span>
          <b>
            {detalle.resumen.seriesPlanCumplidas}/
            {detalle.resumen.seriesPlanTotal}
          </b>
          <small>cumplidas</small>
        </div>
        <div className="tile">
          <span>Series totales</span>
          <b>{detalle.resumen.seriesTotales}</b>
          <small>
            {detalle.resumen.ejerciciosNoPrevistos} ejercicio
            {detalle.resumen.ejerciciosNoPrevistos === 1 ? '' : 's'} no previsto
            {detalle.resumen.ejerciciosNoPrevistos === 1 ? '' : 's'}
          </small>
        </div>
        <div className="tile">
          <span>Volumen</span>
          <b>{formatKg(detalle.resumen.volumenTotalKg)}</b>
          <small>kg × reps</small>
        </div>
        <div className="tile">
          <span>Rutina</span>
          <b style={{ fontFamily: 'var(--f-body)', fontSize: '1rem' }}>
            {detalle.rutinaNombre}
          </b>
          <small>versión {detalle.numeroVersion}</small>
        </div>
      </div>

      <section className="panel">
        <h2>Planificado vs. ejecutado</h2>
        <p className="small muted">
          Se compara contra la copia de la prescripción tomada al iniciar la
          sesión, no contra la rutina actual.
        </p>

        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Ejercicio</th>
                <th>Objetivo</th>
                <th>Ejecutado</th>
              </tr>
            </thead>
            <tbody>
              {detalle.comparacion.map((item) => (
                <tr key={item.ejercicioId}>
                  <td>
                    <b>{item.ejercicioNombre}</b>{' '}
                    {item.esNoPrevisto && (
                      <span className="badge warn">Adicional</span>
                    )}
                    {item.ejercicioEstado === 'DADO_DE_BAJA' && (
                      <span className="badge bad" style={{ marginLeft: 4 }}>
                        De baja
                      </span>
                    )}
                  </td>
                  <td className="mono small">
                    {item.planificado ? (
                      formatPrescripcion({
                        series: item.planificado.seriesObjetivo,
                        repeticionesObjetivo:
                          item.planificado.repeticionesObjetivo,
                        tipoRegistro: item.tipoRegistro,
                        rpe: item.planificado.rpe,
                        cargaSugerida: item.planificado.cargaSugerida,
                      })
                    ) : (
                      <span className="muted">sin objetivo</span>
                    )}
                  </td>
                  <td>
                    {item.seriesEjecutadas.length > 0 ? (
                      <div className="chips">
                        {item.seriesEjecutadas.map((s) => (
                          <span key={s.id} className="chip">
                            {item.tipoRegistro === 'TIEMPO'
                              ? `${s.repeticiones} s`
                              : `${formatKg(s.pesoKg)} kg × ${s.repeticiones}`}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="muted">Sin registrar</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
