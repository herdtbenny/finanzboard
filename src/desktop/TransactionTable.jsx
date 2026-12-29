import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeftRight, ArrowUp, Clock, Repeat, Search, TrendingUp } from 'lucide-react';
import { CategoryIcon } from '../shared/categoryIcons.jsx';
import { isNeutral } from '../shared/categories.js';
import { money } from '../shared/format.js';
import { isBooked } from '../shared/schedule.js';
import { transferTitle } from '../shared/transfers.js';
import { useTransactionList } from '../shared/useTransactionList.js';
import { MASK, useHidden } from '../shared/privacy.js';
import { accountNames } from '../components/Transactions.jsx';
import { MonthSwitch } from '../components/ui.jsx';
import { Empty, PageHead, Segments } from './parts.jsx';

const PAGE = 100;
const TYPES = [['all', 'Alle'], ['out', 'Ausgaben'], ['in', 'Einnahmen']];
const dateLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const weekday = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('de-DE', { weekday: 'short' });

// Umsätze as a table: one row of filters, columns to sort by, a click opens
// the entry. The list itself is the phone's (shared/useTransactionList.js).
export default function TransactionTable({ transactions, recurrings, accounts, balances, pending, month, onMonth, filter, onFilter, account, onAccount, onOpen, onOpenRecurring, categories }) {
    const hidden = useHidden();
    const names = accountNames(accounts);
    const { query, setQuery, q, type, setType, list, open, income, expenses, bookedCount, change } = useTransactionList({
        transactions, recurrings, month, filter, account, onOpen, onOpenRecurring,
    });
    const [sort, setSort] = useState({ by: 'date', dir: -1 });
    const [shown, setShown] = useState(PAGE);
    const search = useRef(null);

    // "/" jumps into the search, as on many sites.
    useEffect(() => {
        const onKey = (e) => {
            if (e.key !== '/' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !search.current) return;
            e.preventDefault();
            search.current.focus();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    // By size, whatever the sign: the first click shows the largest on top.
    const value = { date: (t) => t.booking_date, amount: (t) => Math.abs(t.amount) }[sort.by];
    const rows = [...list].sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) * sort.dir);
    const sortBy = (by) => setSort((s) => ({ by, dir: s.by === by ? -s.dir : -1 }));
    const head = (by, label, right) => (
        <th aria-sort={sort.by === by ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined} className={`py-2 font-normal ${right ? 'pr-5 pl-3 text-right' : 'pr-3 pl-5'}`}>
            <button onClick={() => sortBy(by)} className="inline-flex items-center gap-1 hover:text-ink">
                {label}{sort.by === by && (sort.dir > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
            </button>
        </th>
    );
    const select = 'h-10 max-w-52 truncate rounded-full border border-line bg-card px-3.5 text-sm font-medium';

    return (
        <>
            <PageHead title="Umsätze">
                <label className="flex h-10 w-80 items-center gap-2 rounded-full border border-line bg-card px-4 focus-within:border-ink">
                    <Search size={16} className="shrink-0 text-muted" />
                    <input ref={search} type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="In allen Monaten suchen ( / )" className="w-full bg-transparent text-sm outline-none" />
                </label>
            </PageHead>

            <div className="mb-4 flex flex-wrap items-center gap-2.5">
                {!q && <MonthSwitch month={month} onChange={onMonth} max="9999-12" />}
                <Segments label="Art" options={TYPES} value={type} onChange={(v) => { setType(v); setShown(PAGE); }} />
                {!q && (
                    <select value={filter || ''} onChange={(e) => onFilter(e.target.value || null)} aria-label="Kategorie" className={select}>
                        <option value="">Alle Kategorien</option>
                        {categories.map((c) => <option key={c}>{c}</option>)}
                    </select>
                )}
                {accounts.length > 1 && (
                    <select value={account || ''} onChange={(e) => onAccount(e.target.value || null)} aria-label="Konto" className={select}>
                        <option value="">Alle Konten</option>
                        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                )}
            </div>

            <div className="overflow-hidden rounded-3xl border border-line bg-card">
                <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-line px-5 py-3 text-sm text-muted">
                    <span>{bookedCount} {bookedCount === 1 ? 'Eintrag' : 'Einträge'}{q ? ' gefunden' : ''}</span>
                    {account ? (
                        <>
                            <span>Veränderung <b className={`tabular font-semibold ${change < 0 ? 'text-expense' : 'text-income'}`}>{change > 0 ? '+' : ''}{money(change)}</b></span>
                            <span>Kontostand <b className="tabular font-semibold text-ink">{hidden ? MASK : money(balances[account])}</b></span>
                            {!hidden && Math.abs(pending[account]) > 0.005 && <span>Vorgemerkt <b className="tabular font-semibold">{pending[account] > 0 ? '+' : ''}{money(pending[account])}</b></span>}
                        </>
                    ) : (
                        <>
                            {type !== 'out' && <span>Einnahmen <b className="tabular font-semibold text-income">+{money(income)}</b></span>}
                            {type !== 'in' && <span>Ausgaben <b className="tabular font-semibold text-expense">−{money(expenses)}</b></span>}
                        </>
                    )}
                </div>
                {rows.length ? (
                    <table className="w-full table-fixed text-left text-sm">
                        <colgroup><col className="w-32 xl:w-40" /><col /><col className="w-[24%]" /><col className="w-[16%]" /><col className="w-32 xl:w-36" /></colgroup>
                        <thead className="text-xs text-muted">
                            <tr className="border-b border-line">
                                {head('date', 'Datum')}
                                <th className="px-3 py-2 font-normal">Name</th>
                                <th className="px-3 py-2 font-normal">Kategorie</th>
                                <th className="px-3 py-2 font-normal">Konto</th>
                                {head('amount', 'Betrag', true)}
                            </tr>
                        </thead>
                        <tbody>{rows.slice(0, shown).map((t) => <Row key={t.id} t={t} names={names} onOpen={open} />)}</tbody>
                    </table>
                ) : <Empty>{q ? 'Nichts gefunden.' : 'Keine Umsätze für diese Auswahl.'}</Empty>}
            </div>
            {rows.length > shown && <button onClick={() => setShown(shown + PAGE)} className="mt-4 w-full rounded-full border border-line bg-card py-2.5 text-sm font-medium hover:bg-ink/5">Mehr anzeigen</button>}
        </>
    );
}

function Row({ t, names, onOpen }) {
    // `whole`: the transfer this row is, or (in one account's list) is half of.
    const whole = t.transfer ? t : t.whole;
    const booked = isBooked(t);
    const title = whole ? transferTitle(whole) : t.counterparty || t.purpose || 'Unbekannt';
    const where = whole ? `${names[whole.transfer.from.account_id]} → ${names[whole.transfer.to.account_id]}` : names[t.account_id];
    const sub = [!booked && (t.pending ? 'Nicht bezahlt' : 'Vorgemerkt'), t.counterparty && t.purpose].filter(Boolean).join(' · ');
    const tone = whole || isNeutral(t) ? 'text-muted' : t.amount > 0 ? 'text-income' : 'text-expense';
    return (
        <tr onClick={() => onOpen(whole || t)} className={`cursor-pointer border-b border-line/60 last:border-0 hover:bg-ink/[0.04] ${booked ? '' : 'opacity-50'}`}>
            <td className="tabular truncate py-2 pr-3 pl-5 text-muted"><span className="hidden xl:inline">{weekday(t.booking_date)}, </span>{dateLabel(t.booking_date)}</td>
            <td className="px-3 py-2">
                {/* The row takes the click; the button is there for the keyboard. */}
                <button className="flex max-w-full items-center gap-1.5 text-left font-medium">
                    <span className="truncate">{title}</span>
                    {t.recurring_id && <Repeat size={12} className="shrink-0 text-muted" aria-label="Dauerauftrag" />}
                    {!booked && <Clock size={12} className="shrink-0" />}
                </button>
                {sub && <p className="truncate text-xs text-muted">{sub}</p>}
            </td>
            <td className="px-3 py-2">
                <span className="flex items-center gap-2">
                    {whole
                        ? <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/[0.06]">{t.category === 'Investieren' ? <TrendingUp size={15} /> : <ArrowLeftRight size={15} />}</span>
                        : <CategoryIcon category={t.category} size="sm" />}
                    <span className="truncate">{t.category}</span>
                </span>
            </td>
            <td className="truncate px-3 py-2 text-muted" title={where}>{where}</td>
            <td className={`tabular py-2 pr-5 pl-3 text-right font-semibold ${tone}`}>{!t.transfer && t.amount > 0 ? '+' : ''}{money(t.amount)}</td>
        </tr>
    );
}
