export function formatFecha(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return '—';
  const d =
    typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)
      ? new Date(`${isoOrDate}T00:00:00`)
      : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatFechaCorta(isoOrDate: string | Date): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
}

export function formatHora(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return '';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatKg(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return (Math.round(n * 100) / 100).toString().replace('.', ',');
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPrescripcion(params: {
  series: number;
  repeticionesObjetivo: number;
  tipoRegistro?: 'PESO_REPS' | 'TIEMPO';
  rpe?: number | null;
  cargaSugerida?: number | null;
}): string {
  const unit = params.tipoRegistro === 'TIEMPO' ? ' s' : ' reps';
  let text = `${params.series} × ${params.repeticionesObjetivo}${unit}`;
  if (params.rpe !== null && params.rpe !== undefined) {
    text += ` · RPE ${params.rpe}`;
  }
  if (params.cargaSugerida !== null && params.cargaSugerida !== undefined) {
    text += ` · ${formatKg(params.cargaSugerida)} kg sug.`;
  }
  return text;
}
