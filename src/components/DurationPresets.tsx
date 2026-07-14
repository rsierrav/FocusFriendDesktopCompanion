interface DurationPresetsProps {
  label: string;
  presets: number[];
  selectedMinutes: number;
  disabled?: boolean;
  onSelect: (minutes: number) => void;
}

export function DurationPresets({
  label,
  presets,
  selectedMinutes,
  disabled = false,
  onSelect
}: DurationPresetsProps) {
  return (
    <section className="panel">
      <div className="section-heading">{label}</div>
      <div className="preset-grid">
        {presets.map((minutes) => (
          <button
            className={minutes === selectedMinutes ? "chip selected" : "chip"}
            disabled={disabled}
            key={minutes}
            onClick={() => onSelect(minutes)}
            type="button"
          >
            {minutes}m
          </button>
        ))}
      </div>
    </section>
  );
}
