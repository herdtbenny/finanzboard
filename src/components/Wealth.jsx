import { useMemo, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { money, monthLabel } from '../shared/format.js';
import { balanceSeries, currentMonth } from '../shared/insights.js';
import { today } from '../shared/schedule.js';
import { useDesktop } from '../shared/useDesktop.js';
import { MASK, useHidden } from '../shared/privacy.js';
import LineChart from '../desktop/LineChart.jsx';
import { Panel, Segments, TextButton } from '../desktop/parts.jsx';
import { HideToggle } from './ui.jsx';

// The top of the Übersicht, the same on phone and desktop: total wealth over
// time, and how it splits across the accounts.
const RANGES = [[6, '6 M'], [12, '1 J'], [24, '2 J'], [0, 'Alles']];

export function Wealth({ accounts, transactions }) {
    const hidden = useHidden();
    const show = (n) => (hidden ? MASK : money(n));
    const [range, setRange] = useState(12);
    const series = useMemo(() => {
        const [y, m] = currentMonth().split('-').map(Number);
        const oldest = transactions[transactions.length - 1]?.booking_date || today();
        const months = (y - Number(oldest.slice(0, 4))) * 12 + m - Number(oldest.slice(5, 7)) + 1;
        return balanceSeries(accounts, transactions, range ? range + 1 : Math.max(2, months));
    }, [accounts, transactions, range]);
    const total = series[series.length - 1].value;
    const change = total - series[0].value;
    const every = Math.ceil(series.length / (useDesktop() ? 8 : 5));

    return (
        <Panel className="col-span-12 max-lg:py-4 xl:col-span-8">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3 lg:mb-5">
                <div>
                    <p className="flex items-center gap-1 text-sm text-muted">Gesamtvermögen<HideToggle className="-my-2 hover:bg-ink/5" /></p>
                    <p className="mt-0.5 text-4xl lg:mt-1 lg:text-5xl font-semibold tracking-tight">{show(total)}</p>
                    <p className="mt-1 text-sm text-muted lg:mt-2">
                        <span className={`tabular font-medium ${hidden ? '' : change < 0 ? 'text-expense' : 'text-income'}`}>{!hidden && change > 0 ? '+' : ''}{show(change)}</span> seit Ende {monthLabel(series[0].key)}
                    </p>
                </div>
                <Segments label="Zeitraum" options={RANGES} value={range} onChange={setRange} />
            </div>
            <LineChart
                series={[{ label: 'Vermögen', color: 'var(--color-ink)', values: series.map((p) => p.value), area: true }]}
                labels={series.map((p, i) => ((series.length - 1 - i) % every ? '' : monthLabel(p.key, series.length > 12 ? { month: 'short', year: '2-digit' } : { month: 'short' }).replace('.', '')))}
                titles={series.map((p) => (p.key === currentMonth() ? 'Heute' : `Ende ${monthLabel(p.key)}`))}
                format={show}
                hideScale={hidden}
                height="h-36 lg:h-56"
                ariaLabel={hidden ? 'Vermögensverlauf' : `Vermögensverlauf von ${money(series[0].value)} auf ${money(total)}`}
            />
        </Panel>
    );
}

// On phones a tap on the title folds it.
export function AccountList({ accounts, balances, onAccount, onNewAccount, goTo }) {
    const hidden = useHidden();
    const desktop = useDesktop();
    // Bars share what's on the plus side; a credit card in
    // the red doesn't push the others past 100 %.
    const positive = accounts.reduce((s, a) => s + Math.max(0, balances[a.id]), 0);
    return (
        <Panel
            fold={accounts.length ? 'accounts' : undefined}
            title={<>Konten {!desktop && accounts.length > 0 && <span className="ml-1 text-sm font-normal text-muted">{accounts.length}</span>}</>}
            className="col-span-12 xl:col-span-4"
            right={desktop && accounts.length > 0 && <TextButton onClick={() => goTo('accounts')}>Verwalten</TextButton>}
        >
            {!accounts.length && (
                <button onClick={onNewAccount} className="flex w-full items-center gap-3 rounded-2xl bg-ink/[0.06] px-3 py-3 text-left hover:bg-ink/10 active:bg-ink/10">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper"><Plus size={18} /></span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">Erstes Konto anlegen</span>
                        <span className="block text-xs text-muted">Mit seinem aktuellen Kontostand</span>
                    </span>
                    <ChevronRight size={18} className="text-muted" />
                </button>
            )}
            <ul className="-mx-3 max-lg:-my-2 lg:space-y-0.5">
                {[...accounts].sort((a, b) => balances[b.id] - balances[a.id]).map((a) => {
                    const share = positive > 0 ? Math.max(0, balances[a.id]) / positive : 0;
                    return (
                        <li key={a.id}>
                            <button onClick={() => onAccount(a.id)} className="w-full rounded-2xl px-3 py-2 text-left hover:bg-ink/5 lg:py-2.5 active:bg-ink/5">
                                <span className="flex items-baseline justify-between gap-3 text-sm">
                                    <span className="truncate">{a.name}</span>
                                    <span className="tabular shrink-0">
                                        <span className="mr-2 text-xs text-muted lg:hidden">{Math.round(share * 100)} %</span>
                                        <span className={`font-semibold ${balances[a.id] < 0 && !hidden ? 'text-expense' : ''}`}>{hidden ? MASK : money(balances[a.id])}</span>
                                    </span>
                                </span>
                                <span className="mt-1.5 flex items-center gap-3 lg:mt-2">
                                    <span className="h-1.5 flex-1 rounded-full bg-ink/[0.07]"><span className="block h-full rounded-full bg-ink/80" style={{ width: `${share * 100}%` }} /></span>
                                    <span className="tabular hidden w-9 text-right text-xs text-muted lg:block">{Math.round(share * 100)} %</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </Panel>
    );
}
