import { iconFor } from '../shared/categoryIcons.jsx';

// All categories as chips with icon and name, two per row (three
// on desktop); the chosen (or,
// until one is tapped, the suggested) one is filled.
export default function CategoryPicker({ options, value, onPick }) {
    return (
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-3">
            {options.map((c) => {
                const Icon = iconFor(c);
                const on = c === value;
                return (
                    <button
                        key={c}
                        type="button"
                        title={c}
                        aria-label={c}
                        aria-pressed={on}
                        onClick={() => onPick(c)}
                        className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-left transition-transform active:scale-95 ${on ? 'border-ink bg-ink text-paper' : 'border-line bg-card'}`}
                    >
                        <Icon size={15} strokeWidth={1.8} className="shrink-0" />
                        <span className="truncate text-[13px] leading-5 tracking-tight lg:text-xs lg:tracking-normal">{c}</span>
                    </button>
                );
            })}
        </div>
    );
}
