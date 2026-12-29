import { axisLabel, niceTicks } from '../shared/format.js';
import { Tooltip, useCursor } from './parts.jsx';

// Lines over a shared value scale, with a crosshair that reads out every line
// at once. `series`: [{ label, color, values, area }], null = no value there.
// `labels`: text below each position ('' = none); `titles`: for the readout.
export default function LineChart({ series, labels, titles, format, hideScale, height = 'h-64', ariaLabel }) {
    const n = labels.length;
    const [active, cursor] = useCursor(n);
    const values = series.flatMap((s) => s.values).filter((v) => v != null);
    const ticks = niceTicks(Math.min(0, ...values) === 0 && series.length > 1 ? 0 : Math.min(...values), Math.max(...values), 4);
    const lo = ticks[0];
    const hi = ticks[ticks.length - 1];
    const x = (i) => (n > 1 ? (i / (n - 1)) * 100 : 50);
    const y = (v) => 100 - ((v - lo) / (hi - lo)) * 100;
    const path = (vals) => vals.map((v, i) => (v == null ? '' : `${i && vals[i - 1] != null ? 'L' : 'M'}${x(i)},${y(v)}`)).join(' ');

    return (
        <div className="grid grid-cols-[1fr_auto] gap-x-3">
            <div className={`relative ${height} touch-pan-y rounded-lg outline-offset-4 select-none`} role="img" aria-label={ariaLabel} {...cursor}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
                    {ticks.map((t) => (
                        <line key={t} x1="0" x2="100" y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                    ))}
                    {active != null && <line x1={x(active)} x2={x(active)} y1="0" y2="100" stroke="var(--color-muted)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
                    {series.map((s) => {
                        const last = s.values.findLastIndex((v) => v != null);
                        return (
                            <g key={s.label}>
                                {s.area && last > 0 && <path d={`${path(s.values)} L${x(last)},100 L0,100 Z`} fill={s.color} fillOpacity="0.1" />}
                                <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                            </g>
                        );
                    })}
                </svg>
                {series.map((s) => {
                    const i = active ?? s.values.findLastIndex((v) => v != null);
                    if (s.values[i] == null) return null;
                    return (
                        <span
                            key={s.label}
                            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
                            style={{ left: `${x(i)}%`, top: `${y(s.values[i])}%`, background: s.color }}
                        />
                    );
                })}
                {active != null && (
                    <Tooltip
                        at={x(active)}
                        title={titles[active]}
                        rows={series.filter((s) => s.values[active] != null).map((s) => ({ label: s.label, color: s.color, value: format(s.values[active]) }))}
                    />
                )}
            </div>
            <div className={`relative ${height} w-9 text-[11px] text-muted`}>
                {ticks.map((t) => (
                    <span key={t} className="tabular absolute right-0 -translate-y-1/2" style={{ top: `${y(t)}%` }}>{hideScale ? '•••' : axisLabel(t)}</span>
                ))}
            </div>
            <div className="relative mt-2.5 h-4 text-[11px] text-muted">
                {labels.map((l, i) => l && (
                    <span
                        key={titles[i]}
                        className={`absolute whitespace-nowrap ${i === 0 && n > 1 ? '' : i === n - 1 && n > 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
                        style={{ left: `${x(i)}%` }}
                    >
                        {l}
                    </span>
                ))}
            </div>
        </div>
    );
}
