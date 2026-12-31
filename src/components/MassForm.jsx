import { useState } from 'react';
import PropTypes from 'prop-types';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass, Segmented, Stepper } from './ui/fields';
import { useScheduleStore } from '../store/useScheduleStore';
import { formatDate, formatWeekday } from '../services/dates';

const TYPES = [
    { value: 'solemne', label: 'Solemne' },
    { value: 'extra', label: 'Extra' },
];
const WHO = [
    { value: 'team', label: 'Un equipo' },
    { value: 'everyone', label: 'Todos' },
];
const PLACEMENT = [
    { value: 'replace', label: 'Reemplazarla' },
    { value: 'add', label: 'Añadir otra' },
];

const getFirstDate = (schedule) => schedule.days.map((day) => day.date).sort()[0];

/** El calendario al que corresponde una fecha: el último que empieza antes de ella */
const findSchedule = (schedules, date) => {
    const sorted = [...schedules].sort((a, b) => getFirstDate(a).localeCompare(getFirstDate(b)));
    return sorted.filter((schedule) => getFirstDate(schedule) <= date).at(-1) ?? sorted[0];
};

/** Añade una misa especial, o convierte en especial la de un domingo ya programado */
export const MassForm = ({ schedules, initialDate, onClose, onSaved }) => {
    const { adults: defaultAdults, minors: defaultMinors, addMass } = useScheduleStore();
    const [date, setDate] = useState(initialDate ?? '');
    const [time, setTime] = useState('');
    const [title, setTitle] = useState('');
    const [type, setType] = useState('solemne');
    const [who, setWho] = useState('team');
    const [placement, setPlacement] = useState('replace');
    const [chosenAdults, setAdults] = useState(null);
    const [chosenMinors, setMinors] = useState(null);
    const [saving, setSaving] = useState(false);

    const sundaySchedule = schedules.find((s) => s.days.some((day) => day.date === date && !day.added));
    const sunday = sundaySchedule?.days.find((day) => day.date === date && !day.added);
    const replaces = Boolean(sunday) && placement === 'replace';
    // Mientras no se toquen, los puestos son los del domingo que se convierte
    const adults = chosenAdults ?? (replaces ? sunday.adults : defaultAdults);
    const minors = chosenMinors ?? (replaces ? sunday.minors : defaultMinors);
    const everyone = who === 'everyone';
    const isValid = date && (everyone || adults + minors > 0);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!isValid || saving) return;
        setSaving(true);
        const saved = await addMass({
            schedule: replaces ? sundaySchedule : findSchedule(schedules, date),
            mass: { date, time, type, title: title.trim(), everyone, adults, minors },
            replacedId: replaces ? sunday.id : undefined,
        });
        setSaving(false);
        if (!saved) return;
        onSaved?.(date);
        onClose();
    };

    return (
        <Sheet title={initialDate ? 'Convertir en misa especial' : 'Añadir misa'} onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <Segmented label="Tipo" options={TYPES} value={type} onChange={setType} />
                <Field label="Nombre (opcional)">
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={type === 'solemne' ? 'Ej.: Epifanía del Señor' : 'Ej.: Misa de aniversario'}
                        className={inputClass}
                    />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Fecha">
                        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Hora (opcional)">
                        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
                    </Field>
                </div>
                {sunday && (
                    <Segmented
                        label={`El ${formatWeekday(date).toLowerCase()} ${formatDate(date, { day: 'numeric', month: 'long' })} ya tiene misa`}
                        options={PLACEMENT}
                        value={placement}
                        onChange={setPlacement}
                    />
                )}
                <Segmented label="Quiénes acolitan" options={WHO} value={who} onChange={setWho} />
                {!everyone && (
                    <div className="space-y-3">
                        <Stepper label="Mayores" value={adults} max={20} onChange={setAdults} />
                        <Stepper label="Menores" value={minors} max={20} onChange={setMinors} />
                        <p className="text-sm text-zinc-600">
                            {replaces
                                ? 'Se mantiene a quienes ya estaban asignados, hasta llenar los puestos, y se completa si faltan.'
                                : 'Se elige a quienes más han descansado y menos turnos llevan. El resto del calendario no cambia.'}
                        </p>
                    </div>
                )}
                <Button type="submit" disabled={!isValid || saving} className="w-full">
                    {replaces ? 'Convertir misa' : 'Añadir misa'}
                </Button>
            </form>
        </Sheet>
    );
};

MassForm.propTypes = {
    schedules: PropTypes.array.isRequired,
    initialDate: PropTypes.string,
    onClose: PropTypes.func.isRequired,
    onSaved: PropTypes.func,
};
