import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { CategoryIcon } from '../shared/categoryIcons.jsx';
import { axisLabel, money, monthLabel, niceTicks, shiftMonth } from '../shared/format.js';
import { currentMonth, monthsReport, topPayees } from '../shared/insights.js';
import { useDesktop } from '../shared/useDesktop.js';
import { accountNames, TransactionRow } from '../components/Transactions.jsx';
import { Empty, Legend, PageHead, Panel, Segments, Stat, Tooltip, useCursor } from './parts.jsx';

const short = (k) => monthLabel(k, { month: 'short' }).replace('.', '');
const whole = (n) => Math.round(n).toLocaleString('de-DE');

// A year at a glance: totals, month by month, every category in every month,
// and where the money went. The switch on top scopes the whole page. On phones
// it is the year view inside Analyse, which brings its own title.
export default function Report({ transactions, accounts, onMonth, onCategory, onOpen, goTo }) {
    const now = currentMonth();
    const desktop = useDesktop();
    const [period, setPeriod] = useState('last');
    const years = useMemo(() => {
        const oldest = Number((transactions[transactions.length - 1]?.booking_date || now).slice(0, 4));
        const list = [];
        for (let y = Number(now.slice(0, 4)); y >= oldest; y--) list.push(String(y));
        return list;
    }, [transactions, now]);
    const report = useMemo(() => {
        const keys = Array.from({ length: 12 }, (_, i) => (period === 'last' ? shiftMonth(now, i - 11) : `${period}-${String(i + 1).padStart(2, '0')}`));
        return monthsReport(transactions, keys);
    }, [transactions, period, now]);
    const { total, average, basis } = report;
    const payees = useMemo(() => topPayees(report.expenses), [report]);
    const biggest = useMemo(() => report.expenses.filter((t) => !t.recurring_id).sort((a, b) => a.amount - b.amount).slice(0, 8), [report]);
    const mean = (n) => (basis ? `Ø ${money(n)} im Monat` : '');
    const openMonth = (k) => { onMonth(k); goTo('transactions'); };
    const names = accountNames(accounts);
    const switcher = years.length > (desktop ? 4 : 2) ? (
        <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Zeitraum" className="h-10 rounded-full border border-line bg-card px-4 text-sm font-medium">
            <option value="last">Letzte 12 Monate</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
    ) : <Segments label="Zeitraum" options={[['last', 'Letzte 12 Monate'], ...years.map((y) => [y, y])]} value={period} onChange={setPeriod} />;

    return (
        <>
            {desktop ? <PageHead title="Analyse">{switcher}</PageHead> : <div className="mb-4">{switcher}</div>}

            <div className="grid grid-cols-2 gap-3 lg:gap-5 xl:grid-cols-4">
                <Stat label="Einnahmen" value={money(total.in)} note={mean(average.in)} />
                <Stat label="Ausgaben" value={money(total.out)} note={mean(average.out)} />
                <Stat label="Gespart" value={`${total.net > 0 ? '+' : ''}${money(total.net)}`} tone={total.net < 0 ? 'text-expense' : 'text-income'} note={mean(average.net)} />
                <Stat label="Sparquote" value={total.rate == null ? '–' : `${Math.round(total.rate * 100)} %`} note={total.invested > 0 && `${money(total.invested)} investiert`} />
            </div>

            <Panel
                fold="year-flow" title="Einnahmen und Ausgaben" note={desktop ? 'Monat anklicken öffnet seine Umsätze' : 'Monat antippen für seine Beträge'} className="mt-4 lg:mt-5"
                right={<Legend items={[['Einnahmen', 'var(--color-income)'], ['Ausgaben', 'var(--color-expense)']]} />}
            >
                <Bars key={period} months={report.months} now={now} onSelect={openMonth} />
            </Panel>

            <Matrix key={period} report={report} now={now} onCell={(cat, k) => onCategory(cat, k)} onSelect={openMonth} />

            <div className="mt-4 grid grid-cols-12 gap-4 lg:mt-5 lg:gap-5">
                <Panel fold="year-payees" title="Wohin das Geld geht" note="Ausgaben nach Name, zusammengezählt" className="col-span-12 xl:col-span-6">
                    {!payees.length && <Empty>Keine Ausgaben in diesem Zeitraum.</Empty>}
                    <ul className="space-y-3">
                        {payees.map((p) => (
                            <li key={p.name} className="flex items-center gap-3">
                                <CategoryIcon category={p.category} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="flex justify-between gap-3 text-sm">
                                        <span className="truncate">{p.name} <span className="text-xs text-muted">· {p.count}×</span></span>
                                        <span className="tabular shrink-0 font-semibold">{money(p.sum)}</span>
                                    </p>
                                    <div className="mt-1.5 h-1.5 rounded-full bg-ink/[0.07]"><div className="h-full rounded-full bg-expense" style={{ width: `${(p.sum / payees[0].sum) * 100}%` }} /></div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Panel>
                <Panel fold="year-biggest" title="Größte Ausgaben" note="Einzelne Buchungen, ohne Daueraufträge" className="col-span-12 xl:col-span-6">
                    {biggest.length
                        ? <ul className="-mx-3 -mb-2">{biggest.map((t) => <TransactionRow key={t.id} t={t} onOpen={onOpen} names={names} showDate />)}</ul>
                        : <Empty>Keine einmaligen Ausgaben in diesem Zeitraum.</Empty>}
                </Panel>
            </div>
        </>
    );
}

// A click opens the month. A finger can't hover, so on phones a tap picks the
// month instead and its amounts stand below the chart, with the way in.
function Bars({ months, now, onSelect }) {
    const desktop = useDesktop();
    const n = months.length;
    const [picked, setPicked] = useState(() => Math.max(0, months.findLastIndex((x) => x.key <= now)));
    const [active, cursor] = useCursor(n, true);
    const ticks = niceTicks(0, Math.max(1, ...months.flatMap((m) => [m.in, m.out])), 4);
    const top = ticks[ticks.length - 1];
    const m = active == null ? null : months[active];
    const chosen = months[picked];
    const lit = desktop ? active : picked;
    function tap(e) {
        const r = e.currentTarget.getBoundingClientRect();
        const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
        if (desktop) onSelect(months[i].key);
        else setPicked(i);
    }
    return (
        <>
        <div className="grid grid-cols-[1fr_auto] gap-x-3">
            <div
                {...cursor}
                role="group"
                aria-label="Einnahmen und Ausgaben je Monat. Pfeiltasten wählen, Eingabe öffnet."
                onKeyDown={(e) => { if (e.key === 'Enter' && m) onSelect(m.key); else cursor.onKeyDown(e); }}
                onClick={tap}
                className="relative h-52 cursor-pointer rounded-lg outline-offset-4 lg:h-64"
            >
                {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${(1 - t / top) * 100}%` }} />)}
                <div className="relative flex h-full">
                    {months.map((x, i) => (
                        <div key={x.key} className={`flex h-full flex-1 items-end justify-center gap-[2px] rounded-t-lg ${i === lit ? 'bg-ink/10' : ''}`}>
                            <span className="w-[26%] max-w-5 rounded-t-[4px] bg-income" style={{ height: `${(x.in / top) * 100}%` }} />
                            <span className="w-[26%] max-w-5 rounded-t-[4px] bg-expense" style={{ height: `${(x.out / top) * 100}%` }} />
                        </div>
                    ))}
                </div>
                {desktop && m && (
                    <Tooltip
                        at={((active + 0.5) / n) * 100}
                        title={monthLabel(m.key)}
                        rows={[
                            { label: 'Einnahmen', color: 'var(--color-income)', value: money(m.in) },
                            { label: 'Ausgaben', color: 'var(--color-expense)', value: money(m.out) },
                            { label: 'Gespart', value: `${m.net > 0 ? '+' : ''}${money(m.net)}` },
                        ]}
                    />
                )}
            </div>
            <div className="relative h-52 w-9 lg:h-64 text-[11px] text-muted">
                {ticks.map((t) => <span key={t} className="tabular absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t / top) * 100}%` }}>{axisLabel(t)}</span>)}
            </div>
            <div className="mt-2.5 flex text-[11px] text-muted">{months.map((x) => <span key={x.key} className="flex-1 text-center max-lg:text-[10px]">{short(x.key)}</span>)}</div>
        </div>
        {!desktop && (
            <button onClick={() => onSelect(chosen.key)} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-ink/[0.05] px-4 py-3 text-left active:bg-ink/10">
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{monthLabel(chosen.key)}</span>
                    <span className="tabular mt-0.5 block text-xs text-muted">Gespart {chosen.net > 0 ? '+' : ''}{money(chosen.net)}</span>
                </span>
                <span className="tabular shrink-0 text-right text-sm font-semibold">
                    <span className="block text-income">+{money(chosen.in)}</span>
                    <span className="block text-expense">−{money(chosen.out)}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-muted" />
            </button>
        )}
        </>
    );
}

// Categories × months, darker = more. Whole euros to fit; the exact amount is
// in the cell's title.
function Matrix({ report, now, onCell, onSelect }) {
    const desktop = useDesktop();
    const { months, total, average, basis } = report;
    // Too narrow for a year: start at the latest months, the names stay put.
    const box = useRef(null);
    useLayoutEffect(() => { if (box.current) box.current.scrollLeft = box.current.scrollWidth; }, []);
    const cats = Object.entries(total.byCategory).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...months.flatMap((m) => Object.values(m.byCategory)));
    // By square root: next to a high rent, small amounts still differ.
    const fill = (v) => ({ background: `color-mix(in srgb, var(--color-expense) ${Math.round(6 + Math.sqrt(v / max) * 50)}%, transparent)` });
    const sticky = 'sticky left-0 z-[1] bg-card';
    const num = 'tabular px-1.5 text-right text-xs';
    return (
        <Panel fold="year-categories" title="Kategorien im Vergleich" note={`Ausgaben in ganzen Euro${basis ? `, Ø über ${basis} ${basis === 1 ? 'Monat' : 'Monate'}` : ''} · Feld ${desktop ? 'anklicken' : 'antippen'} zeigt die Umsätze`} className="mt-4 lg:mt-5">
            {!cats.length ? <Empty>Keine Ausgaben in diesem Zeitraum.</Empty> : (
                <div ref={box} className="overflow-x-auto overscroll-x-contain">
                    <table className="w-full min-w-[50rem] lg:min-w-[56rem] border-separate border-spacing-[2px]">
                        <thead>
                            <tr className="text-[11px] text-muted">
                                <th className={`${sticky} text-left font-normal`}>Kategorie</th>
                                {months.map((m) => (
                                    <th key={m.key} className="font-normal">
                                        <button disabled={m.key > now} onClick={() => onSelect(m.key)} className="w-full rounded-md px-1.5 py-1 text-right enabled:hover:text-ink disabled:opacity-40">{short(m.key)}</button>
                                    </th>
                                ))}
                                <th className="px-1.5 text-right font-normal">Ø</th>
                                <th className="px-1.5 text-right font-normal">Summe</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cats.map(([cat, sum]) => (
                                <tr key={cat}>
                                    <th title={cat} className={`${sticky} max-w-28 truncate pr-3 text-left text-xs font-normal lg:max-w-44 lg:text-sm`}>{cat}</th>
                                    {months.map((m) => {
                                        const v = m.byCategory[cat] || 0;
                                        return (
                                            <td key={m.key} className="p-0">
                                                {v > 0
                                                    ? <button onClick={() => onCell(cat, m.key)} style={fill(v)} title={`${cat}, ${monthLabel(m.key)}: ${money(v)}`} className={`${num} h-8 w-full rounded-md hover:outline hover:outline-ink`}>{whole(v)}</button>
                                                    : <span className={`${num} block text-muted/40`}>–</span>}
                                            </td>
                                        );
                                    })}
                                    <td className={`${num} text-muted`}>{whole(average.category(cat))}</td>
                                    <td className={`${num} font-semibold`} title={money(sum)}>{whole(sum)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="font-semibold">
                                <th className={`${sticky} h-9 text-left text-xs lg:text-sm`}>Gesamt</th>
                                {months.map((m) => <td key={m.key} className={num} title={money(m.out)}>{m.out ? whole(m.out) : '–'}</td>)}
                                <td className={num}>{whole(average.out)}</td>
                                <td className={num} title={money(total.out)}>{whole(total.out)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </Panel>
    );
}
