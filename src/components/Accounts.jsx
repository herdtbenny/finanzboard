import { useState } from 'react';
import { Download, LogOut, RefreshCw } from 'lucide-react';
import { amountInput, money, newId, parseAmount, todayIso } from '../shared/format.js';
import { exportCsv } from '../shared/exportCsv.js';
import { isBooked, today } from '../shared/schedule.js';
import Sheet, { DeleteButton, Field, inputClass, SaveButton } from './Sheet.jsx';
import { Card, HideToggle, PageTitle } from './ui.jsx';
import { MASK, useHidden } from '../shared/privacy.js';
import People, { Profile } from './People.jsx';
import Categories from './Categories.jsx';

export default function Accounts({ token, me, onMeChanged, accounts, balances, transactions, categories, onSave, onDelete, onSaveTransactions, onSaveCategory, onDeleteCategory, onLogout }) {
    const [editing, setEditing] = useState(null);
    const [valuing, setValuing] = useState(null);
    const hidden = useHidden();
    const show = (n) => (hidden ? MASK : money(n));
    const counts = {};
    // Only what is booked; vorgemerkt isn't counted anywhere.
    const now = today();
    for (const t of transactions) if (isBooked(t, now)) counts[t.account_id] = (counts[t.account_id] || 0) + 1;
    const total = Object.values(balances).reduce((s, v) => s + v, 0);

    return (
        <div className="space-y-4 lg:columns-2 lg:gap-5 lg:space-y-0 lg:[&>*]:mb-5 lg:[&>*]:break-inside-avoid lg:[&>*:first-child]:[column-span:all]">
            <PageTitle right={<button onClick={() => setEditing({})} className="mb-1 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium active:bg-ink/5">+ Konto</button>}>Konten</PageTitle>

            <Card className="px-2 py-2">
                {!accounts.length && (
                    <button onClick={() => setEditing({})} className="w-full rounded-[18px] px-3 py-2 text-left text-sm text-muted active:bg-ink/5">
                        Noch keine Konten. <span className="font-medium text-ink">Erstes Konto anlegen</span>
                    </button>
                )}
                <ul>
                    {accounts.map((a) => (
                        <li key={a.id} className="flex items-center gap-1">
                            <button onClick={() => setEditing(a)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[18px] px-3 py-1.5 text-left active:bg-ink/5">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">{a.name}</p>
                                    <p className="text-[11px] text-muted">
                                        {a.kind === 'depot' ? 'Depot · Wert manuell' : `${counts[a.id] || 0} Umsätze`}
                                    </p>
                                </div>
                                <span className={`tabular text-sm font-semibold ${balances[a.id] < 0 && !hidden ? 'text-expense' : ''}`}>{show(balances[a.id])}</span>
                            </button>
                            {a.kind === 'depot' && (
                                <button onClick={() => setValuing(a)} aria-label="Wert aktualisieren" title="Wert aktualisieren" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line active:bg-ink/5">
                                    <RefreshCw size={14} />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
                <div className="mx-3 mt-1 flex items-center justify-between border-t border-line pt-2 text-sm">
                    <span className="flex items-center gap-1 text-muted">Gesamt<HideToggle className="-my-1.5" /></span>
                    <span className="tabular font-semibold">{show(total)}</span>
                </div>
            </Card>

            <Categories categories={categories} onSave={onSaveCategory} onDelete={onDeleteCategory} />

            {me.user.is_admin && <People token={token} me={me} onMeChanged={onMeChanged} />}

            <Card className="p-2">
                <Profile token={token} me={me} />
                <button onClick={() => exportCsv(transactions, accounts)} className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left text-sm font-medium active:bg-ink/5">
                    <Download size={17} /> Umsätze als CSV exportieren
                </button>
                <button onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left text-sm font-medium text-muted active:bg-ink/5">
                    <LogOut size={17} /> Abmelden <span className="font-normal">· auf allen Geräten</span>
                </button>
            </Card>

            {valuing && (
                <DepotValueSheet account={valuing} balance={balances[valuing.id]} transactions={transactions} onSave={onSaveTransactions} onClose={() => setValuing(null)} />
            )}

            {editing && (
                <AccountSheet
                    account={editing}
                    count={accounts.length}
                    onSave={onSave}
                    onDelete={onDelete}
                    onClose={() => setEditing(null)}
                />
            )}
        </div>
    );
}

export function AccountSheet({ account, count, onSave, onDelete, onClose }) {
    const [name, setName] = useState(account.name || '');
    const [opening, setOpening] = useState(account.id ? amountInput(account.opening_balance) : '');
    const [negative, setNegative] = useState(Number(account.opening_balance) < 0);
    // Konto or Depot is chosen when creating; an existing account keeps it.
    const [kind, setKind] = useState(account.kind || 'cash');
    const kindFixed = Boolean(account.id);
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState('');

    const value = opening.trim() ? parseAmount(opening) : 0;
    const valid = name.trim() && Number.isFinite(value);

    async function run(fn) {
        setBusy(true);
        setError('');
        try {
            await fn();
            onClose();
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    }

    function save(e) {
        e.preventDefault();
        if (!valid) return;
        run(() => onSave({
            id: account.id || newId(),
            name,
            kind,
            // A depot's value is set via "Wert aktualisieren", not here.
            opening_balance: kind === 'depot' ? Number(account.opening_balance) || 0 : negative ? -Math.abs(value) : Math.abs(value),
            sort_order: account.id ? account.sort_order : count,
        }));
    }

    function remove() {
        if (!confirmDelete) return setConfirmDelete(true);
        run(() => onDelete(account.id));
    }

    return (
        <Sheet
            title={account.id ? 'Konto bearbeiten' : 'Neues Konto'}
            onClose={onClose}
            action={(
                <>
                    {account.id && <DeleteButton onClick={remove} disabled={busy} confirm={confirmDelete} confirmText="Mit allen Umsätzen?" />}
                    <SaveButton form="account-form" disabled={!valid} busy={busy} />
                </>
            )}
        >
            <form id="account-form" onSubmit={save} className="space-y-4 pb-4">
                <Field label="Name">
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. VR Giro" className={inputClass} />
                </Field>
                <Field label="Art" group>
                    <div className="grid grid-cols-2 rounded-full border border-line bg-card p-1">
                        {[['cash', 'Konto'], ['depot', 'Depot']].map(([k, label]) => (
                            <button key={k} type="button" onClick={() => setKind(k)} disabled={kindFixed && kind !== k} className={`rounded-full py-2 text-sm font-medium disabled:opacity-30 ${kind === k ? 'bg-ink text-paper' : 'text-muted'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                    {kindFixed && <span className="mt-1 block px-1 text-xs text-muted">Die Art lässt sich nach dem Anlegen nicht mehr ändern.</span>}
                    {kind === 'depot' && (
                        <span className="mt-1 block px-1 text-xs text-muted">
                            Umbuchungen hierher zählen als Investieren. Den aktuellen Wert trägst du per „Wert aktualisieren“ ein.
                        </span>
                    )}
                </Field>
                {kind !== 'depot' && <Field label="Anfangssaldo" group>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => setNegative(!negative)} aria-label="Vorzeichen wechseln" className="w-12 shrink-0 rounded-full border border-line bg-card text-lg font-semibold">
                            {negative ? '−' : '+'}
                        </button>
                        <input inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="0,00" className={`${inputClass} tabular`} />
                    </div>
                    <span className="mt-1 block px-1 text-xs text-muted">Der Kontostand an dem Tag, ab dem du Umsätze einträgst.</span>
                </Field>}

                {error && <p className="text-sm text-expense">{error}</p>}
            </form>
        </Sheet>
    );
}

// Sets a depot to its value on a day: books the difference to the balance
// computed for that day as "Wertänderung" (neither income nor expense).
// Against that day's balance, not today's — bookings after it (a Sparplan)
// would otherwise count twice.
function DepotValueSheet({ account, balance, transactions, onSave, onClose }) {
    const [value, setValue] = useState(amountInput(balance));
    const [date, setDate] = useState(todayIso());
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const target = parseAmount(value);
    const before = transactions
        .filter((t) => t.account_id === account.id && !t.pending && t.booking_date <= date)
        .reduce((s, t) => s + t.amount, Number(account.opening_balance) || 0);
    const diff = Math.round((target - before) * 100) / 100;

    async function save(e) {
        e.preventDefault();
        if (!Number.isFinite(target) || !diff) return onClose();
        setBusy(true);
        try {
            await onSave([{
                id: newId(),
                account_id: account.id,
                booking_date: date,
                amount: diff,
                counterparty: 'Wert aktualisiert',
                purpose: `Depotwert ${money(target)}`,
                category: 'Wertänderung',
            }]);
            onClose();
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    }

    return (
        <Sheet title={`${account.name}: Wert`} onClose={onClose} action={<SaveButton form="depot-form" disabled={!Number.isFinite(target)} busy={busy} />}>
            <form id="depot-form" onSubmit={save} className="space-y-4 pb-4">
                <Field label="Aktueller Depotwert">
                    <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ''))} className={`${inputClass} tabular text-lg font-semibold`} />
                </Field>
                <Field label="Stand vom">
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                </Field>
                {Number.isFinite(target) && diff !== 0 && (
                    <p className={`px-1 text-sm ${diff > 0 ? 'text-income' : 'text-expense'}`}>
                        {diff > 0 ? '+' : ''}{money(diff)} seit dem letzten Stand – zählt nicht als Einnahme oder Ausgabe.
                    </p>
                )}
                {error && <p className="text-sm text-expense">{error}</p>}
            </form>
        </Sheet>
    );
}
