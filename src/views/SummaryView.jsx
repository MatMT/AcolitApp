import { useState } from 'react';
import { ChartNoAxesColumn, Download, RotateCcw } from 'lucide-react';
import PropTypes from 'prop-types';
import { Button } from '../components/ui/Button';
import { EmptyState, Panel, ViewHeader } from '../components/ui/layout';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { createFile, downloadFile } from '../services/files';

const Ranking = ({ title, people, max }) => (
    <Panel title={title}>
        <ul className="space-y-3">
            {[...people]
                .sort((a, b) => b.participations - a.participations || a.name.localeCompare(b.name, 'es'))
                .map((person) => (
                    <li key={person.id}>
                        <div className="flex justify-between gap-3 text-sm">
                            <span className="min-w-0 break-words">
                                {person.name}
                                {!person.active && <span className="text-zinc-600"> (inactivo)</span>}
                            </span>
                            <span className="font-bold tabular-nums">{person.participations}</span>
                        </div>
                        <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-zinc-100">
                            <div className="h-full rounded-full bg-brand-600" style={{ width: `${(person.participations / max) * 100}%` }} />
                        </div>
                    </li>
                ))}
        </ul>
    </Panel>
);

Ranking.propTypes = { title: PropTypes.string.isRequired, people: PropTypes.array.isRequired, max: PropTypes.number.isRequired };

export const SummaryView = () => {
    const { acolytes } = useAcolyteStore();
    const { getHistory, resetParticipations } = useScheduleStore();
    const [failed, setFailed] = useState(false);

    const history = getHistory(acolytes).filter((person) => person.active || person.participations > 0);
    const total = history.reduce((sum, person) => sum + person.participations, 0);
    const max = Math.max(1, ...history.map((person) => person.participations));
    const groups = [
        ['Mayores', history.filter((person) => person.isAdult)],
        ['Menores', history.filter((person) => !person.isAdult)],
    ].filter(([, people]) => people.length > 0);

    const handleReset = () => {
        const question = '¿Empezar a contar los turnos desde cero? Los calendarios se conservan, pero dejarán de contar en el reparto.';
        if (window.confirm(question)) resetParticipations();
    };

    const handleExport = async () => {
        setFailed(false);
        try {
            const { createParticipationPDF } = await import('../services/pdfExport');
            const blob = createParticipationPDF({ title: 'Todos los calendarios confirmados', participations: history });
            downloadFile(createFile(blob, 'participaciones', 'pdf'));
        } catch (error) {
            console.error('No se pudo exportar:', error);
            setFailed(true);
        }
    };

    if (total === 0) {
        return (
            <>
                <ViewHeader title="Resumen" />
                <EmptyState icon={ChartNoAxesColumn} title="Aún no hay turnos" text="Cuando confirmes un calendario verás aquí cuántas veces sirve cada quien." />
            </>
        );
    }

    return (
        <>
            <ViewHeader title="Resumen">
                <Button icon={Download} onClick={handleExport}>PDF</Button>
            </ViewHeader>
            {failed && <p role="alert" className="mb-4 text-sm font-medium text-red-700">No se pudo crear el archivo. Inténtalo de nuevo.</p>}
            <p className="-mt-3 mb-5 text-sm text-zinc-600">
                {total} turnos en los calendarios confirmados. Con ellos se equilibra el siguiente reparto.
            </p>
            <div className="grid items-start gap-4 md:grid-cols-2">
                {groups.map(([title, people]) => <Ranking key={title} title={title} people={people} max={max} />)}
            </div>
            <Button variant="ghost" icon={RotateCcw} onClick={handleReset} className="mt-6 w-full">Empezar a contar de cero</Button>
        </>
    );
};
