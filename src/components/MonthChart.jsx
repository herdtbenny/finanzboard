import { axisLabel, money, monthLabel, niceTicks, shiftMonth } from '../shared/format.js';
import { currentMonth, monthSummary } from '../shared/insights.js';

const MONTHS = 6;

// Income vs. expenses for six months; tapping a month selects it for the
// whole page. The selected month is drawn at full strength, the rest muted.
// Ends with the current month, or with the chosen one when it lies ahead.
export default function MonthChart({ transactions, month, onSelect }) {
    const now = currentMonth();
    let end = now;
    if (month > now) end = month;
    else if (month < shiftMonth(now, -(MONTHS - 1))) end = shiftMonth(month, MONTHS - 1);
    const keys = Array.from({ length: MONTHS }, (_, i) => shiftMonth(end, i - (MONTHS - 1)));

    const totals = Object.fromEntries(keys.map((k) => [k, monthSummary(transactions, k)]));
    const max = Math.max(1, ...keys.flatMap((k) => [totals[k].in, totals[k].out]));
    // A value scale from 0 to a round top; bars and gridlines share it.
    const ticks = niceTicks(0, max);
    const top = ticks[ticks.length - 1];
    const y = (v) => (1 - v / top) * 100;

    return (
        <section className="rounded-[28px] border border-line bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[15px] font-semibold">Verlauf</h2>
                <div className="flex gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-income" />Einnahmen</span>
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-expense" />Ausgaben</span>
                </div>
            </div>

            <div className="grid grid-cols-[1fr_auto] gap-x-2">
                <div>
                    <div className="relative h-36">
                        {ticks.map((t) => (
                            <div
                                key={t}
                                className={`absolute inset-x-0 border-t ${t === 0 ? 'border-line' : 'border-dashed border-line/60'}`}
                                style={{ top: `${y(t)}%` }}
                            />
                        ))}
                        <div className="relative flex h-full items-end">
                            {keys.map((k) => {
                                const active = k === month;
                                return (
                                    <button
                                        key={k}
                                        onClick={() => onSelect(k)}
                                        aria-label={`${monthLabel(k)}: Einnahmen ${money(totals[k].in)}, Ausgaben ${money(totals[k].out)}`}
                                        className={`flex h-full flex-1 items-end justify-center gap-[2px] rounded-full transition-opacity ${active ? '' : 'opacity-30'}`}
                                    >
                                        <span className="w-3 rounded-t-[4px] bg-income sm:w-4" style={{ height: `${(totals[k].in / top) * 100}%` }} />
                                        <span className="w-3 rounded-t-[4px] bg-expense sm:w-4" style={{ height: `${(totals[k].out / top) * 100}%` }} />
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <div className="mt-2 flex">
                        {keys.map((k) => (
                            <span key={k} className={`flex-1 text-center text-xs ${k === month ? 'font-medium' : 'text-muted'}`}>
                                {monthLabel(k, { month: 'short' }).replace('.', '')}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Value scale */}
                <div className="relative h-36 w-7 text-[10px] text-muted">
                    {ticks.map((t) => (
                        <span key={t} className="tabular absolute right-0 -translate-y-1/2" style={{ top: `${y(t)}%` }}>{axisLabel(t)}</span>
                    ))}
                </div>
            </div>
        </section>
    );
}
