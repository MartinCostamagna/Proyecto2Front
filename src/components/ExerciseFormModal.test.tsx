import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ejerciciosService } from '../services/ejercicios.service';
import type { Ejercicio } from '../types/domain';
import { ExerciseFormModal } from './ExerciseFormModal';

describe('ExerciseFormModal', () => {
  it('valida campos obligatorios y crea un ejercicio nuevo', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const crearSpy = vi
      .spyOn(ejerciciosService, 'crear')
      .mockResolvedValue({} as Ejercicio);

    render(<ExerciseFormModal onClose={onClose} onSaved={onSaved} />);

    await user.click(screen.getByRole('button', { name: 'Crear ejercicio' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El nombre del ejercicio es obligatorio.',
    );

    await user.type(screen.getByLabelText('Nombre'), 'Sentadilla frontal');
    await user.selectOptions(
      screen.getByLabelText('Grupo muscular principal'),
      'Piernas',
    );
    await user.click(screen.getByRole('button', { name: 'Crear ejercicio' }));

    expect(crearSpy).toHaveBeenCalledWith({
      nombre: 'Sentadilla frontal',
      grupoMuscular: 'Piernas',
      descripcionTecnica: null,
      tipoRegistro: 'PESO_REPS',
    });
    expect(onSaved).toHaveBeenCalledWith('Ejercicio agregado al catálogo.');
  });

  it('deshabilita el tipo de registro cuando el ejercicio ya está en uso (RN-06)', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const editarSpy = vi
      .spyOn(ejerciciosService, 'editar')
      .mockResolvedValue({} as Ejercicio);

    render(
      <ExerciseFormModal
        ejercicio={{
          id: 'ej-1',
          nombre: 'Plancha',
          grupoMuscular: 'Core',
          descripcionTecnica: null,
          tipoRegistro: 'TIEMPO',
          creadorId: 't1',
          estado: 'ACTIVO',
          enUso: true,
        }}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByLabelText('Tipo de registro')).toBeDisabled();
    expect(
      screen.getByText(/El tipo de registro no se puede cambiar/),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Nombre'));
    await user.type(screen.getByLabelText('Nombre'), 'Plancha frontal');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(editarSpy).toHaveBeenCalledWith('ej-1', {
      nombre: 'Plancha frontal',
      grupoMuscular: 'Core',
      descripcionTecnica: null,
    });
    expect(onSaved).toHaveBeenCalledWith('Ejercicio actualizado.');
  });
});
