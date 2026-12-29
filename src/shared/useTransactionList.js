import { useMemo, useState } from 'react';
import { isNeutral } from './categories.js';
import { monthKey } from './format.js';
import { summarize } from './insights.js';
import { bookingsFor, isBooked, occurrencesIn } from './schedule.js';
import { mergeTransfers } from './transfers.js';

// The searched and filtered list behind Umsätze, on phone and desktop.
// Searching looks through all months. Without an account filter, transfers
// show as one entry; with one, the list is that account's statement: each
// half of a transfer with its sign.
// Months go on without end: standing orders show in every month ahead, also
// past the month they are booked up to (`projected`, opening the order).
export function useTransactionList({ transactions, recurrings, month, filter, account, onOpen, onOpenRecurring }) {
    const [query, setQuery] = useState('');
    // 'all' | 'out' | 'in'. A category is opened from the expenses (Analyse),
    // so it starts with those: "Sonstiges" exists on both sides.
    const [type, setType] = useState(filter ? 'out' : 'all');
    const q = query.toLowerCase().trim();

    const all = useMemo(() => {
        if (q) return transactions;
        const ahead = recurrings.flatMap((r) => occurrencesIn(r, month).flatMap((d) => bookingsFor(r, d)))
            .map((t) => ({ ...t, amount: Number(t.amount), projected: true, created_at: '' }));
        if (!ahead.length) return transactions;
        return [...ahead, ...transactions].sort((a, b) => b.booking_date.localeCompare(a.booking_date));
    }, [transactions, recurrings, month, q]);
    const open = (t) => (t.projected ? onOpenRecurring(recurrings.find((r) => r.id === t.recurring_id)) : onOpen(t));

    const base = useMemo(() => {
        const merged = mergeTransfers(all);
        if (!account) return merged;
        const wholes = Object.fromEntries(merged.filter((t) => t.transfer).map((t) => [t.transfer_id, t]));
        return all
            .filter((t) => t.account_id === account)
            .map((t) => (t.transfer_id && wholes[t.transfer_id] ? { ...t, whole: wholes[t.transfer_id] } : t));
    }, [all, account]);
    const list = useMemo(() => {
        // Transfers and corrections are neither; they only show under "Alle".
        // Every plus is income, every minus an expense.
        const ofType = (t) => {
            if (type === 'all') return true;
            if (t.transfer || t.whole || isNeutral(t)) return false;
            return type === 'in' ? t.amount > 0 : t.amount < 0;
        };
        if (q) return base.filter((t) => ofType(t) && `${t.counterparty} ${t.purpose} ${t.category} ${String(Math.abs(t.amount)).replace('.', ',')}`.toLowerCase().includes(q));
        return base.filter((t) => ofType(t) && monthKey(t.booking_date) === month && (!filter || t.category === filter));
    }, [base, q, month, filter, type]);

    // Sums leave out what is vorgemerkt: it is listed, but not spent yet.
    const counts = (t) => isBooked(t.whole || t);
    // The line above the list: income and expenses, reckoned like the month
    // card (transfers and corrections left out);
    // in an account's statement, how much that account changed instead.
    const { in: income, out: expenses } = summarize(list.filter((t) => counts(t) && !t.transfer && !t.whole));
    const bookedCount = list.filter(counts).length;
    const change = list.reduce((s, t) => s + (t.transfer || !counts(t) ? 0 : t.amount), 0);

    return { query, setQuery, q, type, setType, list, open, counts, income, expenses, bookedCount, change };
}
