import MonthCard from './MonthCard.jsx';
import { accountNames, TransactionRow } from './Transactions.jsx';
import { AccountList, Wealth } from './Wealth.jsx';
import { mergeTransfers } from '../shared/transfers.js';
import { isBooked, today } from '../shared/schedule.js';
import { Card, CardHeader } from './ui.jsx';

export default function Overview({ accounts, balances, transactions, month, maxMonth, onMonth, onOpen, onAccount, onNewAccount, goTo }) {
    const names = accountNames(accounts);
    // "Zuletzt" shows booked entries only; vorgemerkte are in Umsätze.
    const now = today();
    const recent = mergeTransfers(transactions).filter((t) => isBooked(t, now)).slice(0, 5);

    return (
        <div className="space-y-4">
            <Wealth accounts={accounts} transactions={transactions} />
            <AccountList accounts={accounts} balances={balances} onAccount={onAccount} onNewAccount={onNewAccount} goTo={goTo} />

            <MonthCard transactions={transactions} month={month} maxMonth={maxMonth} onMonth={onMonth} onAll={() => goTo('analysis')} />

            <Card className="px-2 pb-2">
                <div className="px-3"><CardHeader title="Zuletzt" action={recent.length ? 'Alle' : null} onAction={() => goTo('transactions')} /></div>
                {recent.length ? (
                    <ul>
                        {recent.map((t) => <TransactionRow key={t.id} t={t} onOpen={onOpen} names={names} showDate />)}
                    </ul>
                ) : (
                    <p className="px-3 pb-3 text-sm text-muted">
                        Noch keine Umsätze. {accounts.length ? 'Tippe auf + für den ersten.' : 'Leg zuerst ein Konto an, dann kannst du mit + buchen.'}
                    </p>
                )}
            </Card>
        </div>
    );
}
