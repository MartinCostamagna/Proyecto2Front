export interface SubjectOption {
  id: string;
  label: string;
}

interface StudentSelectorProps {
  subjects: SubjectOption[];
  selectedId: string;
  onChange: (id: string) => void;
}

export function StudentSelector({
  subjects,
  selectedId,
  onChange,
}: StudentSelectorProps) {
  if (subjects.length <= 1) return null;

  return (
    <label className="f" style={{ maxWidth: 320 }}>
      <span>Alumno</span>
      <select value={selectedId} onChange={(e) => onChange(e.target.value)}>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}
