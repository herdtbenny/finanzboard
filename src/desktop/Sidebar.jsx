import { useEffect } from 'react';
import { BarChart3, Eye, EyeOff, Home, List, Plus, Repeat, Wallet } from 'lucide-react';
import { setHidden, useHidden } from '../shared/privacy.js';

const NAV = [
    ['overview', 'Übersicht', Home],
    ['transactions', 'Umsätze', List],
    ['analysis', 'Analyse', BarChart3],
    ['recurrings', 'Daueraufträge', Repeat],
    ['accounts', 'Konten', Wallet],
];

// The desktop navigation; "N" opens a new entry from anywhere. `busy`: a
// form is open, so the key must not start another.
export default function Sidebar({ tab, onTab, onAdd, name, busy }) {
    const hidden = useHidden();
    useEffect(() => {
        const onKey = (e) => {
            if (busy || e.key !== 'n' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.body.style.position === 'fixed') return;
            e.preventDefault();
            onAdd();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onAdd, busy]);
    const row = 'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm';
    const EyeIcon = hidden ? EyeOff : Eye;

    return (
        <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col border-r border-line px-4 py-6">
            <p className="px-3.5 text-lg font-semibold tracking-tight">Finanzen</p>
            <button onClick={onAdd} className="mt-6 flex h-11 items-center gap-2 rounded-full bg-ink pr-3 pl-4 text-sm font-semibold text-paper hover:opacity-90">
                <Plus size={18} /> Neuer Umsatz
                <kbd className="ml-auto rounded-md bg-paper/10 px-1.5 py-0.5 font-sans text-xs font-medium">N</kbd>
            </button>
            <nav className="mt-6 space-y-1">
                {NAV.map(([id, label, Icon]) => (
                    <button key={id} onClick={() => onTab(id)} aria-current={tab === id ? 'page' : undefined} className={`${row} ${tab === id ? 'bg-ink/[0.08] font-semibold' : 'text-muted hover:bg-ink/5 hover:text-ink'}`}>
                        <Icon size={18} strokeWidth={tab === id ? 2.2 : 1.8} /> {label}
                    </button>
                ))}
            </nav>
            <button onClick={() => setHidden(!hidden)} aria-pressed={hidden} className={`${row} mt-auto text-muted hover:bg-ink/5 hover:text-ink`}>
                <EyeIcon size={18} strokeWidth={1.8} /> {hidden ? 'Kontostände zeigen' : 'Kontostände verbergen'}
            </button>
            <p className="mt-3 truncate border-t border-line px-3.5 pt-4 text-sm text-muted">{name}</p>
        </aside>
    );
}
