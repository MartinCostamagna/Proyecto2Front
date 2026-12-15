import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { asignacionesService } from '../services/vinculos.service';
import type { RutinaResumen } from '../types/domain';
import { AssignRoutineModal } from './AssignRoutineModal';

const sampleRutina: RutinaResumen = {
  id: 'rut-1',
  nombre: 'Fuerza Base',
  creadorId: 't1',
  versionVigente: 1,
  totalVersiones: 1,
  asignacionesActivas: 0,
  yaFueAsignada: false,
  dias: [],
};

describe('AssignRoutineModal', () => {
  it('valida fechaFin >= fechaInicio (RN-14) y asigna rutina', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onAssigned = vi.fn();
    const asignarSpy = vi
      .spyOn(asignacionesService, 'asignar')
      .mockResolvedValue({ reemplazoAnterior: true } as never);

    render(
      <AssignRoutineModal
        alumnos={[{ id: 'a1', label: 'Martín Gómez' }]}
        rutinas={[sampleRutina]}
        onClose={onClose}
        onAssigned={onAssigned}
      />,
    );

    await user.clear(screen.getByLabelText('Inicio'));
    await user.type(screen.getByLabelText('Inicio'), '2026-12-20');
    await user.type(screen.getByLabelText('Fin (opcional)'), '2026-12-10');
    await user.click(screen.getByRole('button', { name: 'Asignar' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La fecha de fin no puede ser anterior al inicio.',
    );

    await user.clear(screen.getByLabelText('Fin (opcional)'));
    await user.click(screen.getByRole('button', { name: 'Asignar' }));

    expect(asignarSpy).toHaveBeenCalledWith({
      alumnoId: 'a1',
      rutinaId: 'rut-1',
      fechaInicio: '2026-12-20',
      fechaFin: null,
    });
    expect(onAssigned).toHaveBeenCalledWith(true);
  });
});
