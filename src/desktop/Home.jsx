import { useMemo } from 'react';
import { money, monthLabel } from '../shared/format.js';
import { averageBefore, dailyPace, monthSummary, usualSaved } from '../shared/insights.js';
import { isBooked, today } from '../shared/schedule.js';
import { mergeTransfers } from '../shared/transfers.js';
import { accountNames, TransactionRow } from '../components/Transactions.jsx';
import { MonthSwitch } from '../components/ui.jsx';
import CategoryCard from '../components/CategoryCard.jsx';
import PaceCard, { paceNow } from '../components/PaceCard.jsx';
import { AccountList, Wealth } from '../components/Wealth.jsx';
import { Empty, PageHead, Panel, Stat, TextButton } from './parts.jsx';

// Wealth and accounts as of today on top; below, everything about the chosen
// month, and what is coming up next.
export default function Home({ accounts, balances, transactions, month, maxMonth, onMonth, onOpen, onAccount, onCategory, onNewAccount, goTo }) {
    const names = accountNames(accounts);
    const now = today();
    const merged = useMemo(() => mergeTransfers(transactions), [transactions]);
    const recent = merged.filter((t) => isBooked(t, now)).slice(0, 7);
    const upcoming = merged.filter((t) => !isBooked(t, now)).reverse();

    return (
        <>
            <PageHead title="Übersicht" />
            <div className="grid grid-cols-12 gap-5">
                <Wealth accounts={accounts} transactions={transactions} />
                <AccountList accounts={accounts} balances={balances} onAccount={onAccount} onNewAccount={onNewAccount} goTo={goTo} />
            </div>

            <div className="mt-9 mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight">{monthLabel(month)}</h2>
                <MonthSwitch month={month} onChange={onMonth} max={maxMonth} />
            </div>
            <Month transactions={transactions} month={month} onCategory={onCategory} goTo={goTo} />

            <div className="mt-5 grid grid-cols-12 gap-5">
                <Upcoming rows={upcoming} names={names} onOpen={onOpen} goTo={goTo} />
                <Panel title="Zuletzt gebucht" className="col-span-12 xl:col-span-7" right={<TextButton onClick={() => goTo('transactions')}>Alle</TextButton>}>
                    {recent.length
                        ? <ul className="-mx-3 -mb-2">{recent.map((t) => <TransactionRow key={t.id} t={t} onOpen={onOpen} names={names} showDate />)}</ul>
                        : <Empty>Noch keine Umsätze.</Empty>}
                </Panel>
            </div>
        </>
    );
}

function Month({ transactions, month, onCategory, goTo }) {
    const { summary, avg, saved, pace } = useMemo(() => ({
        summary: monthSummary(transactions, month),
        avg: averageBefore(transactions, month),
        saved: usualSaved(transactions, month),
        pace: dailyPace(transactions, month),
    }), [transactions, month]);
    const { spent, usual, running } = paceNow(pace, month);
    const diff = usual == null ? null : spent - usual;

    return (
        <>
            <div className="grid grid-cols-2 gap-5 xl:grid-cols-4">
                <Stat label="Einnahmen" value={money(summary.in)} note={avg && `Ø ${money(avg.in)} im Monat`} />
                <Stat label="Ausgaben" value={money(summary.out)} note={diff != null && `${money(Math.abs(diff))} ${diff > 0 ? 'mehr' : 'weniger'} als üblich${running ? ' bis heute' : ''}`} />
                <Stat
                    label="Gespart" value={`${summary.net > 0 ? '+' : ''}${money(summary.net)}`} tone={summary.net < 0 ? 'text-expense' : 'text-income'}
                    note={[summary.rate != null && summary.net >= 0 && `${Math.round(summary.rate * 100)} % der Einnahmen`, saved != null && `Ø ${money(saved)}`].filter(Boolean).join(' · ')}
                />
                <Stat label="Ausgaben pro Tag" value={money(pace.until ? spent / pace.until : 0)} note={usual != null && `Ø ${money(usual / pace.until)}${running ? ' bis zu diesem Tag' : ''}`} />
            </div>

            <div className="mt-5 grid grid-cols-12 gap-5">
                <PaceCard pace={pace} month={month} className="col-span-12 xl:col-span-7" />

                <CategoryCard key={month} summary={summary} avg={avg} onCategory={onCategory} className="col-span-12 xl:col-span-5" right={<TextButton onClick={() => goTo('analysis')}>Analyse</TextButton>} />
            </div>
        </>
    );
}

// Everything vorgemerkt: unpaid entries and standing orders of the next month.
function Upcoming({ rows, names, onOpen, goTo }) {
    const own = rows.filter((t) => !t.transfer);
    const sum = (sign) => own.reduce((s, t) => s + (Math.sign(t.amount) === sign ? Math.abs(t.amount) : 0), 0);
    return (
        <Panel title="Steht an" note="Vorgemerkt und noch nicht bezahlt" className="col-span-12 xl:col-span-5" right={<TextButton onClick={() => goTo('recurrings')}>Daueraufträge</TextButton>}>
            {!rows.length && <Empty>Nichts vorgemerkt.</Empty>}
            <ul className="-mx-3 -mb-1">{rows.slice(0, 6).map((t) => <TransactionRow key={t.id} t={t} onOpen={onOpen} names={{ ...names, __multi: false }} showDate />)}</ul>
            {own.length > 0 && (
                <p className="mt-3 flex justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
                    <span>{rows.length > 6 ? `${rows.length - 6} weitere · insgesamt` : 'Insgesamt'}</span>
                    <span className="tabular font-medium">
                        {sum(1) > 0 && <span className="text-income">+{money(sum(1))}</span>}
                        {sum(1) > 0 && sum(-1) > 0 && ' · '}
                        {sum(-1) > 0 && <span className="text-expense">−{money(sum(-1))}</span>}
                    </span>
                </p>
            )}
        </Panel>
    );
}
