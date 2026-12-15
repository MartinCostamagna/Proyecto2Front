import type {
  EjercicioEvolucionItem,
  EvolucionResponse,
  SerieRegistradaView,
  SesionDetalleResponse,
  SesionEnCursoView,
  SesionHistorialItem,
} from '../types/domain';
import { apiRequest } from './api.client';

export const sesionesService = {
  obtenerEnCurso(): Promise<{ sesion: SesionEnCursoView | null }> {
    return apiRequest<{ sesion: SesionEnCursoView | null }>('/sesiones/en-curso');
  },

  iniciar(diaRutinaId: string): Promise<SesionEnCursoView> {
    return apiRequest<SesionEnCursoView>('/sesiones/iniciar', {
      method: 'POST',
      body: { diaRutinaId },
    });
  },

  agregarSerie(
    sesionId: string,
    payload: { ejercicioId: string; pesoKg?: number; repeticiones: number },
  ): Promise<SerieRegistradaView> {
    return apiRequest<SerieRegistradaView>(`/sesiones/${sesionId}/series`, {
      method: 'POST',
      body: payload,
    });
  },

  editarSerie(
    sesionId: string,
    serieId: string,
    payload: { pesoKg?: number; repeticiones: number },
  ): Promise<SerieRegistradaView> {
    return apiRequest<SerieRegistradaView>(
      `/sesiones/${sesionId}/series/${serieId}`,
      {
        method: 'PATCH',
        body: payload,
      },
    );
  },

  eliminarSerie(sesionId: string, serieId: string): Promise<void> {
    return apiRequest<void>(`/sesiones/${sesionId}/series/${serieId}`, {
      method: 'DELETE',
    });
  },

  finalizar(sesionId: string): Promise<{ id: string; estado: string }> {
    return apiRequest<{ id: string; estado: string }>(
      `/sesiones/${sesionId}/finalizar`,
      {
        method: 'POST',
      },
    );
  },

  historial(alumnoId?: string): Promise<SesionHistorialItem[]> {
    const qs = alumnoId ? `?alumnoId=${encodeURIComponent(alumnoId)}` : '';
    return apiRequest<SesionHistorialItem[]>(`/sesiones/historial${qs}`);
  },

  detalle(sesionId: string): Promise<SesionDetalleResponse> {
    return apiRequest<SesionDetalleResponse>(`/sesiones/${sesionId}/detalle`);
  },
};

export const evolucionService = {
  ejercicios(alumnoId?: string): Promise<EjercicioEvolucionItem[]> {
    const qs = alumnoId ? `?alumnoId=${encodeURIComponent(alumnoId)}` : '';
    return apiRequest<EjercicioEvolucionItem[]>(`/evolucion/ejercicios${qs}`);
  },

  consultar(ejercicioId: string, alumnoId?: string): Promise<EvolucionResponse> {
    const search = new URLSearchParams({ ejercicioId });
    if (alumnoId) search.set('alumnoId', alumnoId);
    return apiRequest<EvolucionResponse>(`/evolucion?${search.toString()}`);
  },
};
