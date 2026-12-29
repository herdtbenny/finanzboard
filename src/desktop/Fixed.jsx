import { money } from '../shared/format.js';
import { nextDate, perMonth } from '../shared/repeat.js';
import Recurrings from '../components/Recurrings.jsx';
import { CategoryIcon } from '../shared/categoryIcons.jsx';
import { Empty, PageHead, Panel, Stat } from './parts.jsx';

// Daueraufträge: what comes and goes every month without doing anything.
export default function Fixed({ recurrings, accounts, onOpen }) {
    const active = recurrings.filter((r) => nextDate(r));
    const sum = (rows) => rows.reduce((s, r) => s + perMonth(r), 0);
    const out = active.filter((r) => r.kind === 'out');
    const income = sum(active.filter((r) => r.kind === 'in'));
    const fixed = sum(out);
    const invested = sum(active.filter((r) => r.kind === 'transfer' && r.category === 'Investieren'));
    const byCategory = {};
    for (const r of out) byCategory[r.category || 'Sonstiges'] = (byCategory[r.category || 'Sonstiges'] || 0) + perMonth(r);
    const cats = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

    return (
        <>
            <PageHead title="Daueraufträge" />
            <div className="mb-5 grid grid-cols-2 gap-5 xl:grid-cols-4">
                <Stat label="Feste Einnahmen" value={money(income)} note="im Monat" />
                <Stat label="Fixkosten" value={money(fixed)} note={`im Monat · ${money(fixed * 12)} im Jahr`} />
                <Stat label="Bleibt übrig" value={money(income - fixed)} tone={income - fixed < 0 ? 'text-expense' : ''} note="feste Einnahmen − Fixkosten" />
                <Stat label="Investiert" value={money(invested)} note="im Monat" />
            </div>
            <div className="grid grid-cols-12 items-start gap-5">
                <div className="col-span-12 xl:col-span-7"><Recurrings recurrings={recurrings} accounts={accounts} onOpen={onOpen} /></div>
                <Panel title="Fixkosten nach Kategorie" note="Auf den Monat umgerechnet" className="col-span-12 xl:col-span-5">
                    {!cats.length && <Empty>Keine festen Ausgaben.</Empty>}
                    <ul className="space-y-3">
                        {cats.map(([cat, v]) => (
                            <li key={cat} className="flex items-center gap-3">
                                <CategoryIcon category={cat} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="flex justify-between gap-3 text-sm"><span className="truncate">{cat}</span><span className="tabular font-semibold">{money(v)}</span></p>
                                    <div className="mt-1.5 h-1.5 rounded-full bg-ink/[0.07]"><div className="h-full rounded-full bg-expense" style={{ width: `${(v / cats[0][1]) * 100}%` }} /></div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>
        </>
    );
}
