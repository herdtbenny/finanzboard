import { isNeutral } from './categories.js';
import { monthKey, shiftMonth } from './format.js';
import { isBooked, today } from './schedule.js';

// In German time: right after midnight on the 1st it's the new month already.
export const currentMonth = () => today().slice(0, 7);

// Income, expenses and expenses per category of some transactions.
// Transfers, balance corrections and depot value changes are left out; every
// plus is income, every minus an expense. `invested` is what went into a depot.
export function summarize(transactions) {
    const s = { in: 0, out: 0, invested: 0, byCategory: {} };
    for (const t of transactions) {
        if (t.category === 'Investieren' && t.amount > 0) s.invested += t.amount;
        if (isNeutral(t)) continue;
        if (t.amount > 0) { s.in += t.amount; continue; }
        s.out -= t.amount;
        s.byCategory[t.category] = (s.byCategory[t.category] || 0) - t.amount;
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

const daysIn = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5)), 0).getDate();
const spent = (t) => t.amount < 0 && !isNeutral(t);

// Expenses summed up day by day: this month (null for days still to come)
// next to the average of up to `n` months before. Shorter months stay at
// their total on the days they don't have.
export function dailyPace(transactions, key, n = 6) {
    const now = today();
    const firstKey = transactions.length ? monthKey(transactions[transactions.length - 1].booking_date) : key;
    const keys = [];
    for (let i = 1; i <= n && shiftMonth(key, -i) >= firstKey; i++) keys.push(shiftMonth(key, -i));
    const perDay = Object.fromEntries([key, ...keys].map((k) => [k, Array(32).fill(0)]));
    for (const t of transactions) {
        const days = perDay[monthKey(t.booking_date)];
        if (days && spent(t) && isBooked(t, now)) days[Number(t.booking_date.slice(8, 10))] -= t.amount;
    }
    const length = daysIn(key);
    const running = (k) => {
        let sum = 0;
        const full = perDay[k].slice(1).map((v) => (sum += v));
        return full.slice(0, length).map((v, i) => (i === length - 1 ? sum : v));
    };
    const until = key < now.slice(0, 7) ? length : key > now.slice(0, 7) ? 0 : Number(now.slice(8, 10));
    const before = keys.map(running);
    return {
        days: Array.from({ length }, (_, i) => i + 1),
        until,
        current: running(key).map((v, i) => (i < until ? v : null)),
        usual: before.length ? before[0].map((_, i) => before.reduce((s, m) => s + m[i], 0) / before.length) : null,
        months: before.length,
    };
}

// Several months next to each other, for the desktop analysis: the summary of
// each, the total of all, and the average of the finished ones.
export function monthsReport(transactions, keys) {
    const now = today();
    const by = Object.fromEntries(keys.map((k) => [k, []]));
    for (const t of transactions) if (isBooked(t, now)) by[monthKey(t.booking_date)]?.push(t);
    const months = keys.map((key) => ({ key, ...summarize(by[key]) }));
    const total = summarize(keys.flatMap((k) => by[k]));
    // The running month would pull the average down, so it only counts when
    // there is no finished one.
    const withData = months.filter((m) => by[m.key].length);
    const finished = withData.filter((m) => m.key < now.slice(0, 7));
    const basis = finished.length ? finished : withData;
    const mean = (pick) => (basis.length ? basis.reduce((s, m) => s + pick(m), 0) / basis.length : 0);
    return {
        months,
        total,
        average: { in: mean((m) => m.in), out: mean((m) => m.out), net: mean((m) => m.net), category: (c) => mean((m) => m.byCategory[c] || 0) },
        basis: basis.length,
        expenses: keys.flatMap((k) => by[k]).filter(spent),
    };
}

// Where the money went: expenses per name, highest first.
export function topPayees(expenses, n = 8) {
    const by = {};
    for (const t of expenses) {
        const name = (t.counterparty || '').trim();
        if (!name) continue;
        const p = (by[name.toLowerCase()] ??= { name, sum: 0, count: 0, category: t.category });
        p.sum -= t.amount;
        p.count++;
    }
    return Object.values(by).sort((a, b) => b.sum - a.sum).slice(0, n);
}
