export const ROLES_USUARIO = ['ENTRENADOR', 'ALUMNO'] as const;
export type RolUsuario = (typeof ROLES_USUARIO)[number];

export const TIPOS_REGISTRO = ['PESO_REPS', 'TIEMPO'] as const;
export type TipoRegistro = (typeof TIPOS_REGISTRO)[number];

export type EstadoEjercicio = 'ACTIVO' | 'DADO_DE_BAJA';
export type EstadoVinculo = 'PENDIENTE' | 'ACTIVO' | 'FINALIZADO';
export type EstadoSesion = 'EN_CURSO' | 'FINALIZADA';

export const GRUPOS_MUSCULARES = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Brazos',
  'Piernas',
  'Glúteos',
  'Core',
  'Cuerpo completo',
] as const;

export interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  email: string;
  roles: RolUsuario[];
}

export interface Ejercicio {
  id: string;
  nombre: string;
  grupoMuscular: string;
  descripcionTecnica: string | null;
  tipoRegistro: TipoRegistro;
  creadorId: string;
  creadorNombre?: string;
  estado: EstadoEjercicio;
  enUso?: boolean;
}

export interface DetalleEjercicioView {
  id?: string;
  ejercicioId: string;
  ejercicioNombre?: string;
  ejercicioTipoRegistro?: TipoRegistro;
  ejercicioActivo?: boolean;
  orden: number;
  series: number;
  repeticionesObjetivo: number;
  rpe: number | null;
  cargaSugerida: number | null;
}

export interface DiaRutinaView {
  id: string;
  nombre: string;
  orden: number;
  detalles: DetalleEjercicioView[];
}

export interface RutinaResumen {
  id: string;
  nombre: string;
  creadorId: string;
  versionVigente: number;
  totalVersiones: number;
  asignacionesActivas: number;
  yaFueAsignada: boolean;
  dias: DiaRutinaView[];
}

export interface VersionRutinaView {
  id: string;
  numeroVersion: number;
  estado: 'VIGENTE' | 'HISTORICA';
  soloLectura: boolean;
  creadorId: string;
  creadorNombre: string;
  fechaCreacion: string;
  dias: DiaRutinaView[];
}

export interface HistorialVersionesResponse {
  rutinaId: string;
  rutinaNombre: string;
  versiones: VersionRutinaView[];
}

export interface VinculoEntrenadorItem {
  id: string;
  entrenadorId: string;
  alumnoId: string;
  alumnoNombre: string;
  alumnoEmail: string;
  estado: EstadoVinculo;
  fechaInicio: string;
  fechaFin: string | null;
  rutinaActivaNombre: string | null;
}

export interface VinculoAlumnoItem {
  id: string;
  entrenadorId: string;
  alumnoId: string;
  entrenadorNombre: string;
  entrenadorEmail: string;
  estado: EstadoVinculo;
  fechaInicio: string;
  fechaFin: string | null;
}

export interface VinculosResponse {
  comoEntrenador: VinculoEntrenadorItem[];
  comoAlumno: VinculoAlumnoItem[];
}

export interface AsignacionActivaResponse {
  activa: {
    asignacion: {
      id: string;
      alumnoId: string;
      rutinaId: string;
      asignadorId: string;
      asignadorNombre: string;
      fechaInicio: string;
      fechaFin: string | null;
      estado: string;
    };
    rutina: {
      id: string;
      nombre: string;
      versionVigente: {
        id: string;
        numeroVersion: number;
        dias: DiaRutinaView[];
      };
    };
    puedeVerVersiones: boolean;
  } | null;
}

export interface EjercicioPlanificadoView {
  id: string;
  ejercicioId: string;
  ejercicioNombre: string;
  ejercicioTipoRegistro: TipoRegistro;
  orden: number;
  seriesObjetivo: number;
  repeticionesObjetivo: number;
  rpe: number | null;
  cargaSugerida: number | null;
}

export interface SerieRegistradaView {
  id: string;
  ejercicioId: string;
  ejercicioNombre?: string;
  ejercicioTipoRegistro?: TipoRegistro;
  numeroSerie: number;
  pesoKg: number;
  repeticiones: number;
}

export interface SesionEnCursoView {
  id: string;
  alumnoId: string;
  asignacionId: string;
  rutinaId: string;
  rutinaNombre: string;
  numeroVersion: number;
  diaNombre: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoSesion;
  planificados: EjercicioPlanificadoView[];
  series: SerieRegistradaView[];
}

export interface SesionHistorialItem {
  id: string;
  alumnoId: string;
  rutinaId: string;
  rutinaNombre: string;
  numeroVersion: number;
  diaNombre: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoSesion;
  totalSeries: number;
  volumenTotalKg: number;
  cantidadNoPrevistos: number;
}

export interface SesionComparacionItem {
  ejercicioId: string;
  ejercicioNombre: string;
  tipoRegistro: TipoRegistro;
  ejercicioEstado: EstadoEjercicio;
  esNoPrevisto: boolean;
  orden: number | null;
  planificado: {
    seriesObjetivo: number;
    repeticionesObjetivo: number;
    rpe: number | null;
    cargaSugerida: number | null;
  } | null;
  seriesEjecutadas: SerieRegistradaView[];
}

export interface SesionDetalleResponse {
  id: string;
  alumnoId: string;
  alumnoNombre: string;
  rutinaId: string;
  rutinaNombre: string;
  numeroVersion: number;
  diaNombre: string;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoSesion;
  resumen: {
    seriesPlanCumplidas: number;
    seriesPlanTotal: number;
    seriesTotales: number;
    ejerciciosNoPrevistos: number;
    volumenTotalKg: number;
  };
  comparacion: SesionComparacionItem[];
}

export interface EjercicioEvolucionItem {
  id: string;
  nombre: string;
  grupoMuscular: string;
  tipoRegistro: TipoRegistro;
  estado: EstadoEjercicio;
}

export interface PuntoEvolucionView {
  sesionId: string;
  fecha: string;
  cargaMaximaKg: number | null;
  mejor1RMEstimadoKg: number | null;
  mejorDuracionSegundos: number | null;
  mejorSerie: {
    pesoKg: number;
    repeticiones: number;
  } | null;
  esRecordPersonal: boolean;
}

export interface EvolucionResponse {
  ejercicioId: string;
  ejercicioNombre: string;
  tipoRegistro: TipoRegistro;
  resumen: {
    cargaMaximaHistoricaKg: number | null;
    fechaCargaMaxima: string | null;
    maximo1RMEstimadoKg: number | null;
    mejorDuracionHistoricaSegundos: number | null;
    totalSesiones: number;
    totalRecords: number;
  };
  puntos: PuntoEvolucionView[];
}
