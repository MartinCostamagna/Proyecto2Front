import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EvolutionChart } from './EvolutionChart';

describe('EvolutionChart', () => {
  it('renderiza SVG con puntos, marcas de PR y etiqueta final en kg', () => {
    const { container } = render(
      <EvolutionChart
        unit="kg"
        points={[
          { fecha: '2026-12-01T18:00:00Z', value: 60, esPR: false },
          { fecha: '2026-12-08T18:00:00Z', value: 70, esPR: true },
        ]}
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Evolución en kg' }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('circle.pt')).toHaveLength(2);
    expect(container.querySelectorAll('circle.pt.pr')).toHaveLength(1);
    expect(screen.getByText('70 kg')).toBeInTheDocument();
  });

  it('soporta serie única con valor constante sin NaN', () => {
    const { container } = render(
      <EvolutionChart
        unit="s"
        points={[{ fecha: '2026-12-10T18:00:00Z', value: 45, esPR: false }]}
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Evolución en s' }),
    ).toBeInTheDocument();
    const pathD = container.querySelector('path.ln')?.getAttribute('d') ?? '';
    expect(pathD).not.toContain('NaN');
  });
});
