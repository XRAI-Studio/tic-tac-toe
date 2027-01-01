import { LOOKS } from "../game/boardLooks";

/** Picks how the board is dressed. It changes nothing about the game being played. */
export default function LookPicker({ look, onChange, className = "" }) {
  return (
    <div className={className} role="group" aria-label="Board look" data-testid="look-picker">
      <div className="text-xs text-slate-300 mb-1.5">Board look</div>
      <div className="grid grid-cols-2 gap-1.5">
        {LOOKS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            aria-pressed={look === id}
            data-testid={`look-${id}`}
            className={`tap-target rounded border px-2 py-1.5 text-xs transition ${
              look === id ? "text-white border-[#2B4FFF] bg-[#2B4FFF]/40" : "text-slate-200 border-[#2B4FFF]/20 hover:border-[#2B4FFF]/60"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
