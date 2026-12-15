interface ConfirmBannerProps {
  message: string;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmBanner({
  message,
  confirmLabel,
  danger,
  loading,
  onConfirm,
  onCancel,
}: ConfirmBannerProps) {
  return (
    <div className={`banner ${danger ? 'bad' : ''}`} role="alert">
      <p>{message}</p>
      <div className="acts">
        <button
          type="button"
          className={`btn ${danger ? 'danger' : 'primary'}`}
          disabled={loading}
          onClick={onConfirm}
        >
          {loading ? 'Procesando…' : confirmLabel}
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={loading}
          onClick={onCancel}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
