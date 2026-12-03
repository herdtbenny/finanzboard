// One-off: finds bookings that standing orders made twice. Until the fix in
// api/recurrings.js, changing a standing order's start date booked every
// past occurrence again under the new dates, next to the old ones. Dry run by
// default; lists every person's doubles.
//
//   node scripts/find-duplicates.js            → shows what would be deleted
//   node scripts/find-duplicates.js --delete   → deletes it
//
// The bug left two series side by side: the old one, and the new one booked
// in one go afterwards for dates already past. So a booking counts as double
// when it is off the order's current dates and a booking on them that was
// made after its day (created_at) lies less than one period away; the one on
// the current dates stays. Left alone: bookings whose date was changed by
// hand (their id no longer matches their date), and old bookings without
// such a partner — after a change done right, the past stays as it was.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { occurrence } from '../src/shared/schedule.js';

// The n of the period [occurrence n, occurrence n+1) holding `date`; negative
// before the start.
export function periodOf(r, date) {
    const [y, m, d] = r.start_date.split('-').map(Number);
    const [y2, m2, d2] = date.split('-').map(Number);
    let n = r.interval === 'week'
        ? Math.floor((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y, m - 1, d)) / (7 * 86400000 * r.every))
        : Math.floor(((y2 - y) * 12 + (m2 - m)) / ((r.interval === 'year' ? 12 : 1) * r.every));
    while (occurrence(r, n) > date) n--;
    while (occurrence(r, n + 1) <= date) n++;
    return n;
}

// Shortest gap between two occurrences, in days.
const minGap = (r) => ({ week: 7, month: 28, year: 365 }[r.interval]) * r.every;
const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;

// [{ recurring, keep, drop: [occurrence] }]; an occurrence is { date, rows }
// (two rows for a transfer).
export function findDuplicates(recurrings, transactions) {
    const found = [];
    for (const r of recurrings) {
        const prefix = `rec-${r.id}-`;
        const occurrences = new Map();
        for (const t of transactions) {
            if (t.recurring_id !== r.id || !String(t.id).startsWith(prefix)) continue;
            if (t.id.slice(prefix.length, prefix.length + 10) !== t.booking_date) continue;
            const key = t.transfer_id || t.id;
            if (!occurrences.has(key)) occurrences.set(key, { date: t.booking_date, rows: [] });
            occurrences.get(key).rows.push(t);
        }
        const all = [...occurrences.values()];
        const onSchedule = (o) => occurrence(r, periodOf(r, o.date)) === o.date;
        const bookedLate = (o) => o.rows.every((t) => String(t.created_at).slice(0, 10) > t.booking_date);
        const partners = all.filter((o) => onSchedule(o) && bookedLate(o));
        const pairs = new Map();
        for (const o of all) {
            if (onSchedule(o)) continue;
            const near = partners
                .filter((p) => days(p.date, o.date) < minGap(r))
                .sort((a, b) => days(a.date, o.date) - days(b.date, o.date))[0];
            if (!near) continue;
            if (!pairs.has(near)) pairs.set(near, { recurring: r, keep: near, drop: [] });
            pairs.get(near).drop.push(o);
        }
        found.push(...[...pairs.values()].sort((a, b) => a.keep.date.localeCompare(b.keep.date)));
    }
    return found;
}

async function main() {
    const { createClient } = await import('@supabase/supabase-js');
    const write = process.argv[2] === '--delete';
    const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
        .map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]));
    const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const must = ({ data, error }) => { if (error) throw error; return data; };

    const users = Object.fromEntries(must(await db.from('users').select('id,name')).map((u) => [u.id, u.name]));
    const recurrings = must(await db.from('recurrings').select('*'));
    const transactions = [];
    for (let from = 0; ; from += 1000) {
        const page = must(await db.from('transactions').select('id,user_id,booking_date,amount,transfer_id,recurring_id,created_at')
            .not('recurring_id', 'is', null).order('id').range(from, from + 999));
        transactions.push(...page);
        if (page.length < 1000) break;
    }

    const found = findDuplicates(recurrings, transactions);
    if (!found.length) return console.log(`Keine doppelten Buchungen (${recurrings.length} Daueraufträge, ${transactions.length} Buchungen geprüft).`);

    const ids = [];
    for (const { recurring: r, keep, drop } of found) {
        const amount = Math.abs(Number(keep.rows[0].amount)).toFixed(2).replace('.', ',');
        console.log(`${users[r.user_id] || r.user_id} · ${r.counterparty || r.category} (${amount} €): bleibt ${keep.date}, doppelt ${drop.map((o) => o.date).join(', ')}`);
        for (const o of drop) ids.push(...o.rows.map((t) => t.id));
    }
    console.log(`\n${ids.length} Buchung(en) doppelt.`);
    if (!write) return console.log('Nichts geändert. Zum Löschen: node scripts/find-duplicates.js --delete');
    for (let i = 0; i < ids.length; i += 100) must(await db.from('transactions').delete().in('id', ids.slice(i, i + 100)));
    console.log('Gelöscht.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
