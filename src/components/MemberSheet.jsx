import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { UserMinus } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { useScheduleStore } from '../store/useScheduleStore';
import { daysBetween, formatDate, formatWeekday } from '../services/dates';

const formatDay = (date) => formatDate(date, { day: 'numeric', month: 'long' });

/** Misas a una semana o menos: conviene saberlo antes de elegir */
const getNearby = (person, date) =>
    person.served.filter((served) => daysBetween(served, date) <= 7).sort().map(formatDay);

const Candidates = ({ title, people, date, disabled, onChoose }) => {
    if (people.length === 0) return null;
    return (
        <section>
            <h3 className="text-sm font-semibold text-zinc-600">{title}</h3>
            <ul className="mt-1 divide-y divide-zinc-200">
                {people.map((person) => {
                    const nearby = getNearby(person, date);
                    return (
                        <li key={person.id}>
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => onChoose(person)}
                                className="-mx-2 block min-h-12 w-[calc(100%+1rem)] rounded-md px-2 py-2 text-left hover:bg-zinc-100"
                            >
                                <span className="flex items-baseline justify-between gap-3">
                                    <span className="min-w-0 break-words font-medium">{person.name}</span>
                                    <span className="shrink-0 text-sm tabular-nums text-zinc-600">
                                        {person.participations} {person.participations === 1 ? 'turno' : 'turnos'}
                                    </span>
                                </span>
                                {nearby.length > 0 && (
                                    <span className="block text-sm text-amber-800">También sirve el {nearby.join(' y el ')}</span>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

Candidates.propTypes = {
    title: PropTypes.string.isRequired,
    people: PropTypes.array.isRequired,
    date: PropTypes.string.isRequired,
    disabled: PropTypes.bool.isRequired,
    onChoose: PropTypes.func.isRequired,
};

/** Elegir quién sustituye a `person` en una misa, o quién ocupa un puesto libre si no hay `person` */
export const MemberSheet = ({ schedule, mass, person, isAdult, onClose }) => {
    const { getCandidates, changeMember } = useScheduleStore();
    const [saving, setSaving] = useState(false);
    const candidates = useMemo(() => getCandidates(schedule, mass), [getCandidates, schedule, mass]);

    const handleChoose = async (incoming) => {
        setSaving(true);
        const saved = await changeMember({ schedule, dayId: mass.id, outId: person?.id, person: incoming });
        setSaving(false);
        if (saved) onClose();
    };

    const groups = [
        { title: 'Mayores', isAdult: true },
        { title: 'Menores', isAdult: false },
    ].sort((a, b) => (b.isAdult === isAdult) - (a.isAdult === isAdult));

    return (
        <Sheet title={person ? `Cambiar a ${person.name}` : 'Elegir acólito'} onClose={onClose}>
            <div className="space-y-5">
                <p className="text-sm text-zinc-600">
                    {mass.title}, {formatWeekday(mass.date).toLowerCase()} {formatDay(mass.date)}. Primero, quienes más
                    han descansado y menos turnos llevan.
                </p>
                {candidates.length === 0 && <p className="text-sm font-medium">No queda nadie más en el directorio.</p>}
                {groups.map((group) => (
                    <Candidates
                        key={group.title}
                        title={group.title}
                        people={candidates.filter((candidate) => candidate.isAdult === group.isAdult)}
                        date={mass.date}
                        disabled={saving}
                        onChoose={handleChoose}
                    />
                ))}
                {person && (
                    <Button variant="danger" icon={UserMinus} disabled={saving} onClick={() => handleChoose(null)} className="w-full">
                        Quitar y dejar el puesto libre
                    </Button>
                )}
            </div>
        </Sheet>
    );
};

MemberSheet.propTypes = {
    schedule: PropTypes.object.isRequired,
    mass: PropTypes.object.isRequired,
    person: PropTypes.object,
    isAdult: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
};
