import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { sesionesService } from '../services/sesiones.service';
import type { SerieRegistradaView } from '../types/domain';
import { SessionExerciseCard } from './SessionExerciseCard';

describe('SessionExerciseCard', () => {
  it('precarga prescripción, valida carga y agrega, edita y elimina series PESO_REPS', async () => {
    const user = userEvent.setup();
    const onUpdated = vi.fn().mockResolvedValue(undefined);
    const agregarSpy = vi
      .spyOn(sesionesService, 'agregarSerie')
      .mockResolvedValue({} as SerieRegistradaView);
    const editarSpy = vi
      .spyOn(sesionesService, 'editarSerie')
      .mockResolvedValue({} as SerieRegistradaView);
    const eliminarSpy = vi
      .spyOn(sesionesService, 'eliminarSerie')
      .mockResolvedValue({ deleted: true });

    render(
      <SessionExerciseCard
        sesionId="ses-1"
        ejercicioId="ej-1"
        ejercicioNombre="Press de banca"
        tipoRegistro="PESO_REPS"
        planificado={{
          id: 'p1',
          ejercicioId: 'ej-1',
          orden: 1,
          seriesObjetivo: 3,
          repeticionesObjetivo: 8,
          rpe: 8,
          cargaSugerida: 60,
        }}
        series={[
          {
            id: 'ser-1',
            ejercicioId: 'ej-1',
            numeroSerie: 1,
            pesoKg: 60,
            repeticiones: 8,
          },
        ]}
        onUpdated={onUpdated}
      />,
    );

    expect(screen.getByText('1 / 3 series')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agregar serie 2' }));
    expect(agregarSpy).toHaveBeenCalledWith('ses-1', {
      ejercicioId: 'ej-1',
      pesoKg: 60,
      repeticiones: 8,
    });

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const pesoInputs = screen.getAllByLabelText('Peso (kg)');
    await user.clear(pesoInputs[0]);
    await user.type(pesoInputs[0], '65');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(editarSpy).toHaveBeenCalledWith('ses-1', 'ser-1', {
      pesoKg: 65,
      repeticiones: 8,
    });

    await user.click(screen.getByRole('button', { name: 'Quitar' }));
    expect(eliminarSpy).toHaveBeenCalledWith('ses-1', 'ser-1');
  });

  it('oculta campo Peso (kg) en ejercicios de TIEMPO y envía pesoKg = 0', async () => {
    const user = userEvent.setup();
    const onUpdated = vi.fn().mockResolvedValue(undefined);
    const agregarSpy = vi
      .spyOn(sesionesService, 'agregarSerie')
      .mockResolvedValue({} as SerieRegistradaView);

    render(
      <SessionExerciseCard
        sesionId="ses-1"
        ejercicioId="ej-t"
        ejercicioNombre="Plancha"
        tipoRegistro="TIEMPO"
        planificado={null}
        series={[]}
        onUpdated={onUpdated}
      />,
    );

    expect(screen.getByText('No previsto')).toBeInTheDocument();
    expect(screen.queryByLabelText('Peso (kg)')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Duración (s)'), '45');
    await user.click(screen.getByRole('button', { name: 'Agregar serie 1' }));

    expect(agregarSpy).toHaveBeenCalledWith('ses-1', {
      ejercicioId: 'ej-t',
      pesoKg: 0,
      repeticiones: 45,
    });
  });
});
