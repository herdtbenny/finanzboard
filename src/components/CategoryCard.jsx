import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CategoryIcon } from '../shared/categoryIcons.jsx';
import { money } from '../shared/format.js';
import { Empty, Panel } from '../desktop/parts.jsx';

const SHORT = 7;

// A month's expenses per category, the same on phone and desktop. The tick
// marks the average of the months before; a tap opens the category's entries.
export default function CategoryCard({ summary, avg, onCategory, right, className }) {
    const [all, setAll] = useState(false);
    const cats = Object.entries(summary.byCategory).sort((a, b) => b[1] - a[1]);
    const shown = all ? cats : cats.slice(0, SHORT);
    const scale = Math.max(1, ...cats.map(([c, v]) => Math.max(v, avg?.byCategory[c] || 0)));

    return (
        <Panel fold="categories" title="Ausgaben nach Kategorie" note={avg && (avg.months === 1 ? 'Strich = Monat davor' : `Strich = Ø der ${avg.months} Monate davor`)} className={className} right={right}>
            {!cats.length && <Empty>Keine Ausgaben in diesem Monat.</Empty>}
            <ul className="-mx-3 -mb-2">
                {shown.map(([cat, sum]) => {
                    const mean = avg?.byCategory[cat] || 0;
                    return (
                        <li key={cat}>
                            <button onClick={() => onCategory(cat)} title={mean ? `Ø ${money(mean)}` : undefined} className="flex w-full items-center gap-3 rounded-2xl px-3 py-1.5 text-left hover:bg-ink/5 active:bg-ink/5">
                                <CategoryIcon category={cat} size="sm" />
                                <span className="min-w-0 flex-1">
                                    <span className="flex justify-between gap-3 text-sm">
                                        <span className="truncate">{cat}</span>
                                        <span className="tabular shrink-0 font-semibold"><span className="mr-2 text-xs font-normal text-muted">{Math.round((sum / summary.out) * 100)} %</span>{money(sum)}</span>
                                    </span>
                                    <span className="relative mt-1.5 block h-1.5 rounded-full bg-ink/[0.07]">
                                        <span className="block h-full rounded-full bg-expense" style={{ width: `${(sum / scale) * 100}%` }} />
                                        {mean > 0 && <span className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-ink ring-2 ring-card" style={{ left: `calc(${(mean / scale) * 100}% - 1px)` }} />}
                                    </span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {cats.length > SHORT && (
                <button onClick={() => setAll(!all)} aria-expanded={all} className="mt-3 -mb-2 flex w-full items-center justify-center gap-1 rounded-2xl py-2 text-sm text-muted hover:bg-ink/5 active:bg-ink/5">
                    {all ? 'Weniger' : `Alle ${cats.length} zeigen`}
                    <ChevronDown size={15} className={all ? 'rotate-180' : ''} />
                </button>
            )}
        </Panel>
    );
}
