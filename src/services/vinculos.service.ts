import type {
  AsignacionActivaResponse,
  VinculosResponse,
} from '../types/domain';
import { apiRequest } from './api.client';

export const vinculosService = {
  listar(): Promise<VinculosResponse> {
    return apiRequest<VinculosResponse>('/vinculos');
  },

  solicitar(alumnoEmail: string) {
    return apiRequest('/vinculos', {
      method: 'POST',
      body: { alumnoEmail },
    });
  },

  aceptar(vinculoId: string) {
    return apiRequest(`/vinculos/${vinculoId}/aceptar`, {
      method: 'PATCH',
    });
  },

  finalizar(vinculoId: string) {
    return apiRequest(`/vinculos/${vinculoId}/finalizar`, {
      method: 'PATCH',
    });
  },
};

export const asignacionesService = {
  obtenerActiva(): Promise<AsignacionActivaResponse> {
    return apiRequest<AsignacionActivaResponse>('/asignaciones/activa');
  },

  asignar(payload: {
    alumnoId: string;
    rutinaId: string;
    fechaInicio: string;
    fechaFin?: string | null;
  }): Promise<{ reemplazoAnterior: boolean }> {
    return apiRequest<{ reemplazoAnterior: boolean }>('/asignaciones', {
      method: 'POST',
      body: payload,
    });
  },
};
