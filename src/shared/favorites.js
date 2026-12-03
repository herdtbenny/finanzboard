import { isNeutral } from './categories.js';
import { addDays, isBooked, today } from './schedule.js';

const median = (list) => {
    const s = [...list].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

// Quick entries for the + form: the names booked most often in the last
// `days`, each with what it usually is — direction, category and account of
// the latest booking, the amount as the median of the last five (so one big
// shop doesn't set the usual one). Transfers, standing-order bookings and
// corrections are left out; a name needs at least two bookings. `transactions`
// newest first.
export function favorites(transactions, n = 6, days = 120) {
    const now = today();
    const since = addDays(now, -days);
    const groups = new Map();
    for (const t of transactions) {
        if (t.booking_date < since || !isBooked(t, now) || t.transfer_id || t.recurring_id || isNeutral(t)) continue;
        const key = (t.counterparty || '').trim().toLowerCase();
        if (!key) continue;
        if (!groups.has(key)) groups.set(key, { latest: t, count: 0, amounts: [] });
        const g = groups.get(key);
        g.count++;
        if (g.amounts.length < 5 && Math.sign(t.amount) === Math.sign(g.latest.amount)) g.amounts.push(Math.abs(t.amount));
    }
    return [...groups.values()]
        .filter((g) => g.count >= 2)
        .sort((a, b) => b.count - a.count || b.latest.booking_date.localeCompare(a.latest.booking_date))
        .slice(0, n)
        .map(({ latest, amounts }) => ({
            name: latest.counterparty.trim(),
            kind: latest.amount > 0 ? 'in' : 'out',
            amount: Math.round(median(amounts) * 100) / 100,
            category: latest.category,
            accountId: latest.account_id,
        }));
}
