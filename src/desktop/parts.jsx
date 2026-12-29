import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useFold } from '../shared/useFold.js';
import { useDesktop } from '../shared/useDesktop.js';

// Building blocks of the desktop pages, partly used on phones too.
// `fold` names a card that a tap on its title folds up on phones. `right` sits
// beside the title (there below it), `action` always beside it.
export function Panel({ fold, action, ...props }) {
    const desktop = useDesktop();
    if (fold && !desktop) return <FoldPanel name={fold} action={action} {...props} />;
    return <PlainPanel {...props} right={props.right || action} />;
}

function FoldPanel({ name, title, note, right, action, className = '', children }) {
    const [closed, toggle] = useFold(name);
    return (
        <section className={`min-w-0 rounded-[28px] border border-line bg-card px-5 py-2 ${className}`}>
            <div className="-mx-3 flex items-center">
                <button onClick={toggle} aria-expanded={!closed} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 text-left active:bg-ink/5">
                    <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold">{title}</span>
                        {note && !closed && <span className="mt-0.5 block text-xs text-muted">{note}</span>}
                    </span>
                    {!action && <Chevron closed={closed} />}
                </button>
                {action && !closed && action}
                {action && <button onClick={toggle} aria-hidden tabIndex={-1} className="py-2.5 pr-3 pl-1"><Chevron closed={closed} /></button>}
            </div>
            {!closed && (
                <div className="pt-1 pb-3">
                    {right && <div className="mb-4">{right}</div>}
                    {children}
                </div>
            )}
        </section>
    );
}

const Chevron = ({ closed }) => <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${closed ? '' : 'rotate-180'}`} />;

function PlainPanel({ title, note, right, className = '', children }) {
    return (
        <section className={`min-w-0 rounded-[28px] border border-line bg-card p-5 lg:rounded-3xl ${className}`}>
            {title && (
                <div className="mb-4 flex items-start justify-between gap-x-4 gap-y-2 max-lg:flex-wrap">
                    <div className="min-w-0">
                        <h2 className="text-[15px] font-semibold">{title}</h2>
                        {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
                    </div>
                    {right}
                </div>
            )}
            {children}
        </section>
    );
}

export function PageHead({ title, children }) {
    return (
        <header className="mb-6 flex min-h-10 flex-wrap items-center justify-between gap-3">
            <h1 className="text-[28px] font-semibold tracking-tight">{title}</h1>
            {children}
        </header>
    );
}

export function Stat({ label, value, note, tone = '' }) {
    return (
        <div className="min-w-0 rounded-3xl border border-line bg-card px-4 py-3.5 lg:px-5 lg:py-4">
            <p className="text-sm text-muted">{label}</p>
            <p className={`mt-1 truncate text-lg lg:text-2xl font-semibold tracking-tight ${tone}`}>{value}</p>
            <p className="mt-1 min-h-4 text-xs text-muted">{note}</p>
        </div>
    );
}

export function Segments({ options, value, onChange, label }) {
    return (
        <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-card p-0.5">
            {options.map(([v, text]) => (
                <button
                    key={v}
                    onClick={() => onChange(v)}
                    aria-pressed={value === v}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${value === v ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
                >
                    {text}
                </button>
            ))}
        </div>
    );
}

export function TextButton({ onClick, children }) {
    return <button onClick={onClick} className="-my-1 shrink-0 rounded-full px-3 py-1 text-sm text-muted hover:bg-ink/5 hover:text-ink">{children}</button>;
}

export const Empty = ({ children }) => <p className="py-6 text-center text-sm text-muted">{children}</p>;

// Which position of a chart is pointed at: by mouse or finger, or with the arrow keys
// once the chart has the focus. `slots`: positions are columns, not points.
export function useCursor(count, slots) {
    const [active, setActive] = useState(null);
    const clamp = (i) => Math.max(0, Math.min(count - 1, i));
    const point = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const f = (e.clientX - r.left) / r.width;
        setActive(clamp(slots ? Math.floor(f * count) : Math.round(f * (count - 1))));
    };
    const props = {
        tabIndex: 0,
        onPointerDown: point,
        onPointerMove: point,
        onPointerLeave: () => setActive(null),
        onFocus: (e) => e.currentTarget.matches(':focus-visible') && setActive(count - 1),
        onBlur: () => setActive(null),
        onKeyDown: (e) => {
            const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (!step) return;
            e.preventDefault();
            setActive((a) => clamp((a ?? count - 1) + step));
        },
    };
    // Fewer months after a filter change must not leave the cursor outside.
    return [active != null && active < count ? active : null, props];
}

// Readout beside the cursor; on phones above the chart, clear of the finger and
// always within its width. `at` is the cursor's position in percent.
export function Tooltip({ at, title, rows }) {
    const desktop = useDesktop();
    let place = { bottom: 'calc(100% + 8px)', left: `${at}%`, transform: `translateX(-${at}%)` };
    if (desktop) place = at > 55 ? { top: 0, right: `calc(${100 - at}% + 14px)` } : { top: 0, left: `calc(${at}% + 14px)` };
    return (
        <div
            className="pointer-events-none absolute z-10 min-w-44 rounded-2xl border border-line bg-paper px-3.5 py-2.5 text-xs shadow-xl shadow-black/40"
            style={place}
        >
            <p className="mb-1.5 text-muted">{title}</p>
            {rows.map((r) => (
                <p key={r.label} className="flex items-center gap-2 py-0.5 whitespace-nowrap">
                    <span className="h-0.5 w-3 rounded-full" style={{ background: r.color || 'transparent' }} />
                    <span className="flex-1 text-muted">{r.label}</span>
                    <span className="tabular ml-3 font-semibold">{r.value}</span>
                </p>
            ))}
        </div>
    );
}

export function Legend({ items }) {
    return (
        <div className="flex shrink-0 gap-4 text-xs text-muted">
            {items.map(([label, color]) => (
                <span key={label} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: color }} />{label}</span>
            ))}
        </div>
    );
}
