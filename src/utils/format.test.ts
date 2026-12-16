import { describe, expect, it } from 'vitest';
import {
  formatFecha,
  formatFechaCorta,
  formatHora,
  formatKg,
  formatPrescripcion,
  todayIsoDate,
} from './format';

describe('format utils', () => {
  it('formatea fechas, horas y kg con tolerancia a valores nulos o inválidos', () => {
    expect(formatFecha(null)).toBe('—');
    expect(formatFecha('no-fecha')).toBe('—');
    expect(formatFecha('2026-12-15')).not.toBe('—');

    expect(formatFechaCorta('invalida')).toBe('');
    expect(formatFechaCorta('2026-12-15T12:00:00Z')).toMatch(/\d{2}\/\d{2}/);

    expect(formatHora(undefined)).toBe('');
    expect(formatHora('invalida')).toBe('');
    expect(formatHora('2026-12-15T15:30:00Z')).toMatch(/\d{2}:\d{2}/);

    expect(formatKg(null)).toBe('—');
    expect(formatKg(Number.NaN)).toBe('—');
    expect(formatKg(62.5)).toBe('62,5');
    expect(formatKg(80)).toBe('80');
  });

  it('retorna todayIsoDate en formato YYYY-MM-DD', () => {
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('formatea prescripciones de PESO_REPS y TIEMPO con RPE y carga sugerida', () => {
    expect(
      formatPrescripcion({
        series: 3,
        repeticionesObjetivo: 8,
        tipoRegistro: 'PESO_REPS',
        rpe: 8,
        cargaSugerida: 62.5,
      }),
    ).toBe('3 × 8 reps · RPE 8 · 62,5 kg sug.');

    expect(
      formatPrescripcion({
        series: 4,
        repeticionesObjetivo: 45,
        tipoRegistro: 'TIEMPO',
      }),
    ).toBe('4 × 45 s');
  });
});
