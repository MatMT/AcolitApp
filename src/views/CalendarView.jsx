import { useState } from 'react';
import PropTypes from 'prop-types';
import { CalendarDays, ChevronLeft, ChevronRight, Download, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '../components/ui/Button';
import { EmptyState, Panel, ViewHeader } from '../components/ui/layout';
import { ExportSheet } from '../components/ExportSheet';
import { MassForm } from '../components/MassForm';
import { MassList } from '../components/MassList';
import { useScheduleStore } from '../store/useScheduleStore';
import { getAllMasses, getExportScopes, getMonths, getScheduleTitle } from '../services/scheduleModel';
import { formatMonth, getMonthKey, toDateKey } from '../services/dates';

/** El mes actual si tiene misas; si no, el siguiente que tenga, o el último */
const getDefaultMonth = (months) => {
    const current = getMonthKey(toDateKey(new Date()));
    return months.find((month) => month >= current) ?? months.at(-1);
};

export const CalendarView = ({ onPlan }) => {
    const { schedules, deleteSchedule } = useScheduleStore();
    const [selectedMonth, setSelectedMonth] = useState(null);
    const [exporting, setExporting] = useState(null);
    const [isAdding, setIsAdding] = useState(false);

    if (schedules.length === 0) {
        return (
            <>
                <ViewHeader title="Calendario" />
                <EmptyState
                    icon={CalendarDays}
                    title="Aún no hay calendario"
                    text="Genera una propuesta, revísala y confírmala. Las misas aparecerán aquí, mes a mes."
                >
                    <Button onClick={onPlan}>Planificar</Button>
                </EmptyState>
            </>
        );
    }

    const allMasses = getAllMasses(schedules);
    const months = getMonths(allMasses);
    const month = months.includes(selectedMonth) ? selectedMonth : getDefaultMonth(months);
    const index = months.indexOf(month);

    const handleDelete = (schedule) => {
        const extras = schedule.days.filter((day) => day.added).length;
        const detail = extras > 0 ? ' También se eliminarán sus misas añadidas.' : '';
        if (window.confirm(`¿Eliminar el calendario ${getScheduleTitle(schedule)}?${detail} No se puede deshacer.`)) {
            deleteSchedule(schedule.id);
        }
    };

    return (
        <>
            <ViewHeader title="Calendario">
                <Button variant="secondary" icon={Plus} onClick={() => setIsAdding(true)}>Misa</Button>
                <Button icon={Download} onClick={() => setExporting(month)}>Exportar</Button>
            </ViewHeader>

            <nav aria-label="Mes" className="mb-4 flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-1">
                <IconButton icon={ChevronLeft} label="Mes anterior" disabled={index === 0} onClick={() => setSelectedMonth(months[index - 1])} />
                <p aria-live="polite" className="font-bold">{formatMonth(month)}</p>
                <IconButton icon={ChevronRight} label="Mes siguiente" disabled={index === months.length - 1} onClick={() => setSelectedMonth(months[index + 1])} />
            </nav>

            <MassList
                masses={allMasses.filter((mass) => getMonthKey(mass.date) === month)}
                allMasses={allMasses}
                schedules={schedules}
            />

            <div className="mt-8">
                <Panel title="Períodos confirmados">
                    <ul className="-my-2 divide-y divide-zinc-200">
                        {getExportScopes(schedules).periods.map((period) => (
                            <li key={period.value} className="flex items-center gap-1 py-2">
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">{period.label}</p>
                                    <p className="text-sm text-zinc-600">{period.masses.length} misas</p>
                                </div>
                                <IconButton icon={Download} label={`Exportar ${period.label}`} onClick={() => setExporting(period.value)} />
                                <IconButton
                                    icon={Trash2}
                                    label={`Eliminar ${period.label}`}
                                    onClick={() => handleDelete(schedules.find((s) => s.id === period.value))}
                                    className="hover:bg-red-50 hover:text-red-700"
                                />
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>

            {exporting && <ExportSheet schedules={schedules} initialValue={exporting} onClose={() => setExporting(null)} />}
            {isAdding && (
                <MassForm
                    schedules={schedules}
                    onClose={() => setIsAdding(false)}
                    onSaved={(date) => setSelectedMonth(getMonthKey(date))}
                />
            )}
        </>
    );
};

CalendarView.propTypes = { onPlan: PropTypes.func.isRequired };
