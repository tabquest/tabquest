export interface ToggleProps {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export const Toggle = ({ label, hint, on, onChange }: ToggleProps) => (
  <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
    <span>
      <span className="font-semibold">{label}</span>
      {hint && <span className="block text-sm text-soft">{hint}</span>}
    </span>
    <input
      type="checkbox"
      checked={on}
      onChange={(event) => onChange(event.target.checked)}
      className="tick mt-1"
    />
  </label>
);
