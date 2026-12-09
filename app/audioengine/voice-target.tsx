import { useId } from "react";

export type VoiceTarget = "male" | "nonbinary" | "female";

export type GenderTarget = {
  id: VoiceTarget;
  label: string;
  low: number;
  high: number;
};

export const GenderTargets: GenderTarget[] = [
  { id: "male", label: "Male", low: 100, high: 145 },
  { id: "nonbinary", label: "Nonbinary", low: 145, high: 185 },
  { id: "female", label: "Female", low: 170, high: 220 },
];

type Props = {
  value: VoiceTarget;
  onChange: (v: VoiceTarget) => void;
};

export function VoiceTargetSlider({ value, onChange }: Props) {
  const id = useId();
  const index = GenderTargets.findIndex((t) => t.id === value);
  const current = GenderTargets[index];

  return (
    <div className="w-full max-w-sm flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        Target voice
      </label>

      <input
        id={id}
        type="range"
        min={0}
        max={GenderTargets.length - 1}
        step={1}
        value={index}
        onChange={(e) => onChange(GenderTargets[Number(e.target.value)].id)}
        aria-valuetext={current.label}
        className="w-full accent-blue-500"
      />

      {/* Labels double as click targets, so the slider is easy on touch screens */}
      <div className="flex justify-between text-sm">
        {GenderTargets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={t.id === value ? "font-bold" : "opacity-60"}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-center">
        Target: {current.low}-{current.high} Hz
      </p>
    </div>
  );
}

export function VoiceTargetSelector({ value, onChange }: Props) {
  const current = GenderTargets.find((t) => t.id === value)!;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        role="radiogroup"
        aria-label="Target voice"
        className="inline-flex rounded-lg border border-blue-500 overflow-hidden"
      >
        {GenderTargets.map((t, i) => {
          const selected = t.id === value;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(t.id)}
              className={[
                "px-4 py-2 font-semibold transition-colors",
                i > 0 ? "border-l border-blue-500" : "",
                selected
                  ? "bg-blue-500 text-white"
                  : "bg-transparent text-blue-500 hover:bg-blue-500/10",
              ].join(" ")}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <p className="text-sm">
        Target: {current.low}-{current.high} Hz
      </p>
    </div>
  );
}
