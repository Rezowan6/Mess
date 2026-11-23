import { CounterButton } from "./CounterButton";
import { ToggleSwitch } from "./ToggleSwitch";

interface ToggleCounterProps {
  label: string;
  value: number; // 0 = off, >=1 = on
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  error?: string;
  halfStep?: boolean;
}

export function ToggleCounter({
  label,
  value,
  onChange,
  min = 1,
  max = Number.MAX_SAFE_INTEGER,
  error,
  halfStep = false,
}: ToggleCounterProps) {
  const isOn = value > 0;

  const step = halfStep ? 0.5 : 1;
  const effectiveMin = halfStep ? 0.5 : min;

  const normalizeValue = (nextValue: number) => Number(nextValue.toFixed(2));

  const handleIncrement = () => {
    const nextValue = normalizeValue(value + step);

    if (nextValue <= max) {
      onChange(nextValue);
    }
  };

  const handleDecrement = () => {
    const nextValue = normalizeValue(value - step);

    if (nextValue >= effectiveMin) {
      onChange(nextValue);
    }
  };

  return (
    <div className="relative flex items-center justify-between border-b border-theme-border py-2">
      <span className="text-sm font-medium text-theme-text">{label}</span>

      <div className="flex items-center gap-2">
        <ToggleSwitch
          checked={isOn}
          onChange={(checked) => onChange(checked ? effectiveMin : 0)}
        />

        {/* toggle */}
        <div
          className={`absolute right-20 flex items-center transition-all duration-300 ease-in-out ${
            isOn
              ? "visible translate-x-0 opacity-100"
              : "invisible -translate-x-2 opacity-0"
          }`}
        >
          <CounterButton
            position="left"
            onClick={handleDecrement}
            disabled={!isOn || value <= effectiveMin}
          >
            −
          </CounterButton>

          <span className="flex h-7 min-w-8 items-center justify-center px-2 text-sm font-medium text-theme-text">
            {Number.isInteger(value) ? value : value.toFixed(1)}
          </span>

          <CounterButton
            position="right"
            onClick={handleIncrement}
            disabled={value >= max}
          >
            +
          </CounterButton>
        </div>
      </div>

      {error && <p className="text-sm text-theme-danger">{error}</p>}
    </div>
  );
}
