import type {
  HistorialVersionesResponse,
  RutinaResumen,
} from '../types/domain';
import { apiRequest } from './api.client';

export interface GuardarRutinaPayload {
  nombre: string;
  dias: Array<{
    nombre: string;
    orden: number;
    detalles: Array<{
      ejercicioId: string;
      orden: number;
      series: number;
      repeticionesObjetivo: number;
      rpe?: number | null;
      cargaSugerida?: number | null;
    }>;
  }>;
}

export const rutinasService = {
  listarMias(): Promise<RutinaResumen[]> {
    return apiRequest<RutinaResumen[]>('/rutinas');
  },

  obtener(id: string): Promise<RutinaResumen> {
    return apiRequest<RutinaResumen>(`/rutinas/${id}`);
  },

  crear(payload: GuardarRutinaPayload): Promise<RutinaResumen> {
    return apiRequest<RutinaResumen>('/rutinas', {
      method: 'POST',
      body: payload,
    });
  },

  editar(
    id: string,
    payload: GuardarRutinaPayload,
  ): Promise<RutinaResumen & { versionCreada?: boolean }> {
    return apiRequest<RutinaResumen & { versionCreada?: boolean }>(
      `/rutinas/${id}`,
      {
        method: 'PUT',
        body: payload,
      },
    );
  },

  historialVersiones(id: string): Promise<HistorialVersionesResponse> {
    return apiRequest<HistorialVersionesResponse>(`/rutinas/${id}/versiones`);
  },
};
