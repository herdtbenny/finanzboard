import { money, monthLabel } from '../shared/format.js';
import { currentMonth } from '../shared/insights.js';
import LineChart from '../desktop/LineChart.jsx';
import { Empty, Legend, Panel } from '../desktop/parts.jsx';

// Where a month's expenses stand: spent so far and what is usual by the same
// day — mid-month, a whole month's average would be no fair comparison.
export function paceNow(pace, month) {
    return {
        spent: pace.current[pace.until - 1] || 0,
        usual: pace.usual && pace.until ? pace.usual[pace.until - 1] : null,
        running: month === currentMonth(),
    };
}

// Expenses summed up day by day against the months before (dailyPace).
// `perDay` puts the expenses per day on top, for pages without the figures.
export default function PaceCard({ pace, month, perDay, className }) {
    const { spent, usual } = paceNow(pace, month);
    const name = monthLabel(month, { month: 'long' });
    const before = pace.months === 1 ? 'dem Monat davor' : `dem Schnitt der ${pace.months} Monate davor`;
    return (
        <Panel
            fold="pace"
            title={perDay ? 'Ausgaben pro Tag' : 'Ausgaben im Monatsverlauf'}
            note={pace.usual ? `Aufsummiert, verglichen mit ${before}` : 'Aufsummiert Tag für Tag'}
            className={className}
            right={pace.usual && <Legend items={[[name, 'var(--color-expense)'], ['Üblich', 'var(--color-muted)']]} />}
        >
            {perDay && pace.until > 0 && (
                <p className="-mt-1 mb-5 flex items-baseline gap-2">
                    <span className="text-2xl font-semibold tracking-tight">{money(spent / pace.until)}</span>
                    {usual != null && <span className="text-xs text-muted">Ø {money(usual / pace.until)}</span>}
                </p>
            )}
            {pace.until || pace.usual ? (
                <LineChart
                    series={[
                        pace.usual && { label: 'Üblich', color: 'var(--color-muted)', values: pace.usual },
                        pace.until && { label: name, color: 'var(--color-expense)', values: pace.current, area: true },
                    ].filter(Boolean)}
                    labels={pace.days.map((d) => (d === 1 || (d % 5 === 0 && d < pace.days.length - 2) || d === pace.days.length ? `${d}.` : ''))}
                    titles={pace.days.map((d) => `Bis ${d}. ${name}`)}
                    format={money}
                    ariaLabel={`Ausgaben im ${monthLabel(month)}: ${money(spent)}${usual != null ? `, üblich ${money(usual)}` : ''}`}
                />
            ) : <Empty>Dieser Monat liegt noch vor dir.</Empty>}
        </Panel>
    );
}
