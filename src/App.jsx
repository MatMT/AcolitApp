import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChartNoAxesColumn, Users, WandSparkles, X } from 'lucide-react';
import { IconButton } from './components/ui/Button';
import { Footer } from './components/Footer';
import { LiturgyLabel } from './components/LiturgyLabel';
import { CalendarView } from './views/CalendarView';
import { PeopleView } from './views/PeopleView';
import { PlanView } from './views/PlanView';
import { RegisterView } from './views/RegisterView';
import { SummaryView } from './views/SummaryView';
import { useAcolyteStore } from './store/useAcolyteStore';
import { useScheduleStore } from './store/useScheduleStore';
import { useStorageStore } from './store/useStorageStore';
import { isRegisterRoute, parseRequest } from './services/acolyteModel';
import { getLiturgicalDay } from './services/liturgy';
import { applyTheme, useToday } from './theme';
import { clearHash, useHash } from './useHash';

const TABS = [
    { id: 'calendar', label: 'Calendario', icon: CalendarDays },
    { id: 'plan', label: 'Planificar', icon: WandSparkles },
    { id: 'people', label: 'Acólitos', icon: Users },
    { id: 'summary', label: 'Resumen', icon: ChartNoAxesColumn },
];

const Admin = () => {
    const loadAcolytes = useAcolyteStore((state) => state.load);
    const loadSchedules = useScheduleStore((state) => state.load);
    const hasDraft = useScheduleStore((state) => Boolean(state.draft));
    const { status, setStatus, saveFailed, dismissSaveError } = useStorageStore();
    const [tab, setTab] = useState('calendar');
    const today = useToday();
    const hash = useHash();
    const request = useMemo(() => parseRequest(hash), [hash]);

    // Una solicitud de alta se revisa en Acólitos
    useEffect(() => {
        if (request) setTab('people');
    }, [request]);

    useEffect(() => {
        Promise.all([loadAcolytes(), loadSchedules()])
            .then(() => setStatus('ready'))
            .catch((error) => {
                console.error('No se pudieron cargar los datos:', error);
                setStatus('error');
            });
    }, [loadAcolytes, loadSchedules, setStatus]);

    if (status === 'loading') return null;

    if (status === 'error') {
        return (
            <p role="alert" className="mx-auto max-w-sm p-6 pt-24 text-center">
                No se pudieron leer los datos guardados en este navegador. No se ha modificado nada; recarga la página
                para intentarlo de nuevo.
            </p>
        );
    }

    const goTo = (id) => {
        setTab(id);
        window.scrollTo(0, 0);
    };

    return (
        <div className="md:pl-56">
            {/* Barra inferior en móvil, lateral en escritorio */}
            <nav
                aria-label="Secciones"
                className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white md:inset-y-0 md:right-auto md:w-56 md:border-r md:border-t-0 md:p-4"
            >
                <p className="hidden px-3 pb-6 pt-2 text-xl font-bold text-brand-700 md:block">AcolitApp</p>
                <ul className="flex md:flex-col md:gap-1">
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <li key={id} className="flex-1">
                            <button
                                type="button"
                                aria-current={tab === id ? 'page' : undefined}
                                onClick={() => goTo(id)}
                                className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-semibold -outline-offset-2 md:h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-sm ${
                                    tab === id ? 'text-brand-700 md:bg-brand-50' : 'text-zinc-600 hover:text-zinc-900'
                                }`}
                            >
                                <Icon size={22} strokeWidth={tab === id ? 2.4 : 1.8} aria-hidden="true" />
                                {label}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>

            <main className="mx-auto max-w-3xl px-4 pb-28 pt-5 md:pb-12 md:pt-10">
                {saveFailed && (
                    <div role="alert" className="mb-5 flex items-center justify-between gap-2 rounded-lg bg-red-50 py-1 pl-4 pr-1 text-sm font-medium text-red-800">
                        No se pudo guardar el último cambio en este navegador. Inténtalo de nuevo.
                        <IconButton icon={X} label="Cerrar aviso" onClick={dismissSaveError} className="text-red-800 hover:bg-red-100" />
                    </div>
                )}
                <LiturgyLabel day={getLiturgicalDay(today)} prefix="Hoy" className="mb-3" />
                {tab === 'calendar' && <CalendarView onPlan={() => goTo('plan')} />}
                {tab === 'plan' && <PlanView onConfirmed={() => goTo('calendar')} onAddPeople={() => goTo('people')} />}
                {tab === 'people' && <PeopleView request={request ?? undefined} onRequestDone={clearHash} />}
                {tab === 'summary' && <SummaryView />}
                {/* En el borrador lo taparía la barra de confirmar */}
                {!(tab === 'plan' && hasDraft) && <Footer />}
            </main>
        </div>
    );
};

const App = () => {
    const today = useToday();
    const hash = useHash();
    useEffect(() => applyTheme(today), [today]);
    return isRegisterRoute(hash) ? <RegisterView /> : <Admin />;
};

export default App;
