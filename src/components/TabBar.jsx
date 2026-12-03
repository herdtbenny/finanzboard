import { BarChart3, Home, List, Plus, Wallet } from 'lucide-react';
import { haptic } from './ui.jsx';

export const TABS = [
    { id: 'overview', label: 'Übersicht', Icon: Home },
    { id: 'transactions', label: 'Umsätze', Icon: List },
    null,
    { id: 'analysis', label: 'Analyse', Icon: BarChart3 },
    { id: 'accounts', label: 'Konten', Icon: Wallet },
];

// Floats above the page as a rounded bar, clear of the screen edges; a pill
// glides behind the active tab.
export default function TabBar({ tab, onTab, onAdd }) {
    const col = TABS.findIndex((t) => t?.id === tab);
    return (
        <nav
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3"
            style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
        >
            <div className="pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 items-center rounded-[26px] border border-line bg-card/80 px-2 py-1.5 shadow-xl shadow-black/50 backdrop-blur-xl">
                <div className="pointer-events-none absolute inset-y-1.5 left-2 w-[calc((100%-1rem)/5)] transition-transform duration-300 ease-out" style={{ transform: `translateX(${col * 100}%)` }}>
                    <div className="mx-auto h-full w-[4.25rem] rounded-2xl bg-ink/[0.07]" />
                </div>
                {TABS.map((t) =>
                    t ? (
                        <button
                            key={t.id}
                            onClick={() => { if (t.id !== tab) haptic(); onTab(t.id); }}
                            aria-current={tab === t.id ? 'page' : undefined}
                            className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] ${tab === t.id ? 'font-semibold text-ink' : 'text-muted'}`}
                        >
                            <t.Icon size={22} strokeWidth={tab === t.id ? 2.2 : 1.7} />
                            {t.label}
                        </button>
                    ) : (
                        <div key="add" className="flex justify-center">
                            <button
                                onClick={() => { haptic(12); onAdd(); }}
                                aria-label="Umsatz hinzufügen"
                                className="flex size-12 items-center justify-center rounded-full bg-ink text-paper shadow-lg shadow-black/25 transition-transform active:scale-90"
                            >
                                <Plus size={26} />
                            </button>
                        </div>
                    ),
                )}
            </div>
        </nav>
    );
}
