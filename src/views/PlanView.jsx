import { useState } from 'react';
import PropTypes from 'prop-types';
import { ChevronDown, Plus, RefreshCw, Trash2, UserPlus, WandSparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Stepper } from '../components/ui/fields';
import { EmptyState, Panel, ViewHeader } from '../components/ui/layout';
import { FirstTeam } from '../components/FirstTeam';
import { MassForm } from '../components/MassForm';
import { MassList } from '../components/MassList';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { getMasses, getMonths, getScheduleTitle, getUpcomingSundays } from '../services/scheduleModel';
import { getNextPeriod } from '../services/participationHistory';
import { formatDate, formatMonth, getMonthKey, toDateKey } from '../services/dates';

/** Avisa si con el directorio actual no se llenan los puestos */
const getShortage = ({ adultsCount, minorsCount, adults, minors, fillShortage }) => {
    const missing = [
        adultsCount < adults && `${adults - adultsCount} de mayores`,
        minorsCount < minors && `${minors - minorsCount} de menores`,
    ].filter(Boolean);
    if (missing.length === 0) return null;
    const isCovered = fillShortage && adultsCount + minorsCount >= adults + minors;
    return `No hay gente para todos los puestos: quedan ${missing.join(' y ')} por misa. ${
        isCovered ? 'Los cubrirá la otra categoría.' : 'Se quedarán libres.'
    }`;
};

/** Ej.: "3 mayores y 1 menor" */
const describeSeats = ({ adults, minors }) =>
    [
        adults > 0 && `${adults} ${adults === 1 ? 'mayor' : 'mayores'}`,
        minors > 0 && `${minors} ${minors === 1 ? 'menor' : 'menores'}`,
    ].filter(Boolean).join(' y ');

/** Ajustes del reparto. `onChange` se llama con cada cambio ya aplicado. */
const SettingFields = ({ hasMonths = true, onChange }) => {
    const { scheduleMonths, adults, minors, fillShortage, updateSettings } = useScheduleStore();
    const update = (changes) => {
        updateSettings(changes);
        onChange?.();
    };
    return (
        <>
            {hasMonths && <Stepper label="Meses" value={scheduleMonths} min={1} max={12} onChange={(value) => update({ scheduleMonths: value })} />}
            <Stepper label="Mayores por misa" value={adults} min={minors === 0 ? 1 : 0} max={10} onChange={(value) => update({ adults: value })} />
            <Stepper label="Menores por misa" value={minors} min={adults === 0 ? 1 : 0} max={10} onChange={(value) => update({ minors: value })} />
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-zinc-700">
                Si falta gente, cubrir con la otra categoría
                <input
                    type="checkbox"
                    checked={fillShortage}
                    onChange={(e) => update({ fillShortage: e.target.checked })}
                    className="h-6 w-6 shrink-0 accent-brand-700"
                />
            </label>
        </>
    );
};

SettingFields.propTypes = { hasMonths: PropTypes.bool, onChange: PropTypes.func };

/** Los ajustes no cambian lo ya confirmado: si no coinciden, se avisa y se ofrece rehacerlo */
const RedoNotice = () => {
    const { schedules, adults, minors, redoSchedule } = useScheduleStore();
    const today = toDateKey(new Date());
    const isDifferent = (day) => !day.replaced && (day.adults !== adults || day.minors !== minors);
    const schedule = schedules.find((s) => getUpcomingSundays(s, today).some(isDifferent));
    if (!schedule) return null;

    const sundays = getUpcomingSundays(schedule, today);
    const format = (date) => formatDate(date, { day: 'numeric', month: 'long' });
    return (
        <Panel title="Ya tienes domingos confirmados">
            <p className="text-sm text-zinc-700">
                Del {format(sundays[0].date)} al {format(sundays.at(-1).date)} hay equipos de{' '}
                {describeSeats(sundays.find(isDifferent))}. Tus ajustes ({describeSeats({ adults, minors })}) solo se usan
                en calendarios nuevos.
            </p>
            <Button
                variant="secondary"
                icon={RefreshCw}
                onClick={() => {
                    redoSchedule(schedule);
                    window.scrollTo(0, 0);
                }}
                className="mt-4 w-full"
            >
                Rehacer con {describeSeats({ adults, minors })}
            </Button>
            <p className="mt-2 text-sm text-zinc-600">
                Cambiarán los equipos de esas fechas. Podrás revisarlos antes de confirmar.
            </p>
        </Panel>
    );
};

const Settings = () => {
    useAcolyteStore(); // los turnos previstos dependen de quiénes están activos
    const { schedules, adults, minors, fillShortage, getExpectedParticipations } = useScheduleStore();
    const { startDate, lastConfirmedDate } = getNextPeriod(schedules);
    const expected = getExpectedParticipations();
    const shortage = getShortage({ ...expected, adults, minors, fillShortage });

    return (
        <Panel>
            <div className="space-y-4">
                <SettingFields />
                <hr className="border-zinc-200" />
                <FirstTeam />
                <hr className="border-zinc-200" />
                <p className="text-sm text-zinc-600">
                    {lastConfirmedDate
                        ? `Continúa después del ${formatDate(lastConfirmedDate, { day: 'numeric', month: 'long', year: 'numeric' })}, el último domingo confirmado.`
                        : `Empieza a contar desde el ${formatDate(startDate, { day: 'numeric', month: 'long' })}.`}{' '}
                    Son {expected.sundays} domingos: unos {expected.perAdult.toLocaleString('es-ES')} turnos por mayor y{' '}
                    {expected.perMinor.toLocaleString('es-ES')} por menor.
                </p>
                {shortage && <p className="text-sm font-medium text-red-700">{shortage}</p>}
            </div>
        </Panel>
    );
};

const Draft = ({ onConfirmed }) => {
    const { draft, adults, minors, generateDraft, discardDraft, confirmDraft } = useScheduleStore();
    const [isAdding, setIsAdding] = useState(false);
    const isRedo = Boolean(draft.replaces);
    const today = toDateKey(new Date());
    const allMasses = getMasses(draft);
    const masses = allMasses.filter((mass) => !isRedo || mass.date > today);

    const handleConfirm = async () => {
        if (await confirmDraft()) onConfirmed();
    };

    return (
        <>
            <ViewHeader title="Borrador">
                <Button variant="secondary" icon={Plus} onClick={() => setIsAdding(true)}>Misa</Button>
            </ViewHeader>
            <p className="-mt-3 mb-5 text-sm text-zinc-600">
                {getScheduleTitle(draft)}. Revísalo antes de confirmar.
                {isRedo && ' Sustituirá al calendario confirmado; lo que ya pasó no cambia.'}
            </p>

            <details className="group mb-6 rounded-xl border border-zinc-200 bg-white px-4">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-zinc-700 [&::-webkit-details-marker]:hidden">
                    Equipos de {describeSeats({ adults, minors })}
                    <span className="flex items-center gap-1 text-brand-700">
                        Cambiar
                        <ChevronDown size={20} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                    </span>
                </summary>
                <div className="space-y-4 border-t border-zinc-200 py-4">
                    <SettingFields hasMonths={!isRedo} onChange={generateDraft} />
                    <p className="text-sm text-zinc-600">Cada cambio genera otra propuesta.</p>
                </div>
            </details>

            <div className="space-y-8 pb-24">
                {getMonths(masses).map((month) => (
                    <section key={month}>
                        <h2 className="mb-3 font-bold">{formatMonth(month)}</h2>
                        <MassList
                            masses={masses.filter((mass) => getMonthKey(mass.date) === month)}
                            allMasses={allMasses}
                            schedules={[draft]}
                        />
                    </section>
                ))}
                <Button variant="danger" icon={Trash2} onClick={discardDraft} className="w-full">Descartar borrador</Button>
            </div>

            <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-zinc-200 bg-white p-3 md:bottom-0 md:left-56">
                <div className="mx-auto flex max-w-3xl gap-3">
                    <Button variant="secondary" icon={RefreshCw} onClick={generateDraft} className="flex-1 md:flex-none">Otra propuesta</Button>
                    <Button onClick={handleConfirm} className="flex-1">Confirmar</Button>
                </div>
            </div>

            {isAdding && <MassForm schedules={[draft]} onClose={() => setIsAdding(false)} />}
        </>
    );
};

Draft.propTypes = { onConfirmed: PropTypes.func.isRequired };

export const PlanView = ({ onConfirmed, onAddPeople }) => {
    const { acolytes } = useAcolyteStore();
    const { draft, generateDraft } = useScheduleStore();

    if (draft) return <Draft onConfirmed={onConfirmed} />;

    return (
        <>
            <ViewHeader title="Planificar" />
            {!acolytes.some((a) => a.active) ? (
                <EmptyState
                    icon={UserPlus}
                    title={acolytes.length === 0 ? 'Primero, los acólitos' : 'No hay acólitos activos'}
                    text={
                        acolytes.length === 0
                            ? 'Añádelos uno a uno o importa tu lista para poder repartir las misas.'
                            : 'Marca como activos a quienes van a servir para poder repartir las misas.'
                    }
                >
                    <Button onClick={onAddPeople}>Ir a Acólitos</Button>
                </EmptyState>
            ) : (
                <div className="space-y-4">
                    <Settings />
                    <RedoNotice />
                    <Button
                        icon={WandSparkles}
                        onClick={() => {
                            generateDraft();
                            window.scrollTo(0, 0);
                        }}
                        className="min-h-12 w-full text-base"
                    >
                        Generar propuesta
                    </Button>
                </div>
            )}
        </>
    );
};

PlanView.propTypes = { onConfirmed: PropTypes.func.isRequired, onAddPeople: PropTypes.func.isRequired };
