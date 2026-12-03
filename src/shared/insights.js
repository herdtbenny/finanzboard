import { isNeutral, isRefund } from './categories.js';
import { monthKey, shiftMonth } from './format.js';
import { isBooked, today } from './schedule.js';

// In German time: right after midnight on the 1st it's the new month already.
export const currentMonth = () => today().slice(0, 7);

// Income, expenses and expenses per category of some transactions.
// Transfers, balance corrections and depot value changes are left out; money
// coming back under an expense category lowers it (isRefund). When more came
// back than was spent in that category (paid back a month later), the rest
// counts as income, so no category goes below zero. `invested` is what went
// into a depot.
export function summarize(transactions) {
    const s = { in: 0, out: 0, invested: 0, byCategory: {} };
    for (const t of transactions) {
        if (t.category === 'Investieren' && t.amount > 0) s.invested += t.amount;
        if (isNeutral(t)) continue;
        if (t.amount < 0 || isRefund(t)) s.byCategory[t.category] = (s.byCategory[t.category] || 0) - t.amount;
        else s.in += t.amount;
    }
    for (const [c, v] of Object.entries(s.byCategory)) {
        if (v > 0.005) { s.out += v; continue; }
        s.in -= Math.min(0, v);
        delete s.byCategory[c];
    }
    s.net = s.in - s.out;
    s.rate = s.in > 0 ? s.net / s.in : null;
    return s;
}

// The summary of one month. Only what is booked counts — vorgemerkt (not paid
// yet, or dated ahead) shows in the list of transactions and nowhere else.
export function monthSummary(transactions, key) {
    const now = today();
    return summarize(transactions.filter((t) => monthKey(t.booking_date) === key && isBooked(t, now)));
}

// Average expenses of the `n` months before `key` that have any data at all,
// overall and per category.
export function averageBefore(transactions, key, n = 6) {
    const months = [];
    const firstKey = transactions.length ? monthKey(transactions[transactions.length - 1].booking_date) : key;
    for (let i = 1; i <= n; i++) {
        const k = shiftMonth(key, -i);
        if (k < firstKey) break;
        months.push(monthSummary(transactions, k));
    }
    if (!months.length) return null;
    const byCategory = {};
    for (const m of months) for (const [c, v] of Object.entries(m.byCategory)) byCategory[c] = (byCategory[c] || 0) + v / months.length;
    return {
        out: months.reduce((s, m) => s + m.out, 0) / months.length,
        in: months.reduce((s, m) => s + m.in, 0) / months.length,
        byCategory,
        months: months.length,
    };
}

// Total balance at the end of each of the last `n` months (the current month
// up to today). Only what is booked counts, nothing vorgemerkt.
export function balanceSeries(accounts, transactions, n = 12) {
    const day = today();
    const now = day.slice(0, 7);
    const keys = Array.from({ length: n }, (_, i) => shiftMonth(now, i - (n - 1)));
    const opening = accounts.reduce((s, a) => s + Number(a.opening_balance), 0);
    const byMonth = {};
    let before = 0;
    for (const t of transactions) {
        if (!isBooked(t, day)) continue;
        const k = monthKey(t.booking_date);
        if (k < keys[0]) before += t.amount;
        else byMonth[k] = (byMonth[k] || 0) + t.amount;
    }
    let running = opening + before;
    return keys.map((key) => {
        running += byMonth[key] || 0;
        return { key, value: running };
    });
}

// How much the total of all accounts changed in a month: every booking
// counts, also depot value changes (transfers cancel out) — except balance
// corrections, which catch up on earlier months instead of this one, and
// anything vorgemerkt.
export function balanceChange(transactions, key) {
    let sum = 0;
    const now = today();
    for (const t of transactions) if (monthKey(t.booking_date) === key && t.category !== 'Kontostand' && isBooked(t, now)) sum += t.amount;
    return sum;
}

// The usual change: average of the `n` months before `key` that have data.
export function usualChange(transactions, key, n = 6) {
    const firstKey = transactions.length ? monthKey(transactions[transactions.length - 1].booking_date) : key;
    const changes = [];
    for (let i = 1; i <= n; i++) {
        const k = shiftMonth(key, -i);
        if (k < firstKey) break;
        changes.push(balanceChange(transactions, k));
    }
    return changes.length ? changes.reduce((s, c) => s + c, 0) / changes.length : null;
}

// Average of what was saved (income − expenses) in the `n` months before
// `key` that have data.
export function usualSaved(transactions, key, n = 6) {
    const firstKey = transactions.length ? monthKey(transactions[transactions.length - 1].booking_date) : key;
    const saved = [];
    for (let i = 1; i <= n; i++) {
        const k = shiftMonth(key, -i);
        if (k < firstKey) break;
        saved.push(monthSummary(transactions, k).net);
    }
    return saved.length ? saved.reduce((s, v) => s + v, 0) / saved.length : null;
}

export function hasMonth(transactions, key) {
    return transactions.length > 0 && monthKey(transactions[transactions.length - 1].booking_date) <= key;
}
