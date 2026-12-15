import type { Ejercicio, TipoRegistro } from '../types/domain';
import { apiRequest } from './api.client';

export interface EjercicioPayload {
  nombre: string;
  grupoMuscular: string;
  descripcionTecnica?: string | null;
  tipoRegistro: TipoRegistro;
}

export const ejerciciosService = {
  listar(params?: {
    grupoMuscular?: string;
    q?: string;
    incluirDadosDeBaja?: boolean;
  }): Promise<Ejercicio[]> {
    const search = new URLSearchParams();
    if (params?.grupoMuscular) search.set('grupoMuscular', params.grupoMuscular);
    if (params?.q) search.set('q', params.q);
    if (params?.incluirDadosDeBaja) search.set('incluirDadosDeBaja', 'true');
    const qs = search.toString();
    return apiRequest<Ejercicio[]>(`/ejercicios${qs ? `?${qs}` : ''}`);
  },

  crear(payload: EjercicioPayload): Promise<Ejercicio> {
    return apiRequest<Ejercicio>('/ejercicios', {
      method: 'POST',
      body: payload,
    });
  },

  editar(id: string, payload: Partial<EjercicioPayload>): Promise<Ejercicio> {
    return apiRequest<Ejercicio>(`/ejercicios/${id}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  darDeBaja(id: string): Promise<Ejercicio> {
    return apiRequest<Ejercicio>(`/ejercicios/${id}/baja`, {
      method: 'PATCH',
    });
  },
};
