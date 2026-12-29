import { isNeutral } from '../shared/categories.js';
import { monthKey } from '../shared/format.js';
import { averageBefore, dailyPace, monthSummary } from '../shared/insights.js';
import { isBooked } from '../shared/schedule.js';
import Report from '../desktop/Report.jsx';
import { Panel, Segments } from '../desktop/parts.jsx';
import CategoryCard from './CategoryCard.jsx';
import MonthChart from './MonthChart.jsx';
import PaceCard from './PaceCard.jsx';
import Recurrings from './Recurrings.jsx';
import { accountNames, TransactionRow } from './Transactions.jsx';
import { MonthSwitch, PageTitle } from './ui.jsx';

// The chosen month, or (`span`) the desktop's report over a year.
export default function Analysis({ transactions, accounts, recurrings, month, maxMonth, onMonth, onCategory, onOpen, onOpenRecurring, span, onSpan, goTo }) {
    const title = <PageTitle right={<Segments label="Ansicht" options={[['month', 'Monat'], ['year', 'Jahr']]} value={span} onChange={onSpan} />}>Analyse</PageTitle>;
    if (span === 'year') {
        return (
            <div className="space-y-4">
                {title}
                <div><Report transactions={transactions} accounts={accounts} onMonth={onMonth} onCategory={onCategory} onOpen={onOpen} goTo={goTo} /></div>
            </div>
        );
    }

    const summary = monthSummary(transactions, month);
    const avg = averageBefore(transactions, month);
    const biggest = transactions
        .filter((t) => monthKey(t.booking_date) === month && t.amount < 0 && !isNeutral(t) && isBooked(t))
        .sort((a, b) => a.amount - b.amount)
        .slice(0, 5);

    return (
        <div className="space-y-4">
            {title}
            <MonthSwitch month={month} onChange={onMonth} max={maxMonth} />

            <MonthChart transactions={transactions} month={month} onSelect={onMonth} />

            <PaceCard perDay pace={dailyPace(transactions, month)} month={month} />

            <CategoryCard key={month} summary={summary} avg={avg} onCategory={onCategory} />

            {biggest.length > 0 && (
                <Panel fold="biggest" title="Größte Ausgaben">
                    <ul className="-mx-3 -my-2">{biggest.map((t) => <TransactionRow key={t.id} t={t} onOpen={onOpen} names={accountNames(accounts)} showDate />)}</ul>
                </Panel>
            )}

            <Recurrings recurrings={recurrings} accounts={accounts} onOpen={onOpenRecurring} />
        </div>
    );
}
