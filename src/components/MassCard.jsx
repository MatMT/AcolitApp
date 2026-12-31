import PropTypes from 'prop-types';
import { ArrowLeftRight, Star, Trash2, Undo2, Users } from 'lucide-react';
import { IconButton } from './ui/Button';
import { LiturgyLabel } from './LiturgyLabel';
import { formatDate, formatWeekday } from '../services/dates';
import { getLiturgicalDay } from '../services/liturgy';

const memberClass = 'flex min-h-10 w-full items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-zinc-900/5';

const Team = ({ label, people, missing, inactiveIds, onChange }) => {
    if (people.length === 0 && missing === 0) return null;
    return (
        <div>
            <p className="text-xs font-semibold text-zinc-500">{label}</p>
            <ul className="-mx-2 text-[15px] leading-5">
                {people.map((person) => (
                    <li key={person.id}>
                        <button type="button" onClick={() => onChange(person)} className={memberClass}>
                            <span className="sr-only">Cambiar a</span>
                            <span className="min-w-0 break-words">
                                {person.name}
                                {inactiveIds.includes(person.id) && (
                                    <span className="block text-sm font-medium text-red-700">Está inactivo</span>
                                )}
                            </span>
                            <ArrowLeftRight size={14} aria-hidden="true" className="shrink-0 text-zinc-400" />
                        </button>
                    </li>
                ))}
                {missing > 0 && (
                    <li>
                        <button type="button" onClick={() => onChange(null)} className={`${memberClass} font-medium text-red-700`}>
                            {missing === 1 ? 'Falta 1' : `Faltan ${missing}`}, elegir
                        </button>
                    </li>
                )}
            </ul>
        </div>
    );
};

Team.propTypes = {
    label: PropTypes.string.isRequired,
    people: PropTypes.array.isRequired,
    missing: PropTypes.number.isRequired,
    inactiveIds: PropTypes.array.isRequired,
    onChange: PropTypes.func.isRequired,
};

/** Una misa solemne en un día verde se celebra de blanco; las demás, del color del día */
const getMassColor = (mass) => {
    const { color } = getLiturgicalDay(mass.date);
    return mass.type === 'solemne' && color === 'green' ? 'white' : color;
};

/** Una misa con su equipo. Al tocar un nombre se cambia por otra persona. */
export const MassCard = ({ mass, repeated, inactiveIds, onChangeMember, onConvert, onRemove }) => (
    <li
        data-liturgy={getMassColor(mass)}
        className={`flex gap-4 rounded-xl border p-4 ${mass.isSpecial ? 'border-brand-200 bg-brand-50' : 'border-zinc-200 bg-white'}`}
    >
        <div className="w-14 shrink-0 text-center">
            <p className="text-3xl font-bold tabular-nums leading-8 text-brand-700">
                {formatDate(mass.date, { day: 'numeric' })}
            </p>
            <p className="text-xs text-zinc-600">{formatWeekday(mass.date)}</p>
        </div>

        <div className="min-w-0 flex-1">
            <div className="-mt-2 flex items-start justify-between gap-2">
                <p className={`pt-2.5 text-sm font-semibold ${mass.isSpecial ? 'text-brand-700' : 'text-zinc-600'}`}>
                    {[mass.title, mass.time].filter(Boolean).join(', ')}
                </p>
                {mass.isSpecial ? (
                    <IconButton
                        icon={mass.replaced ? Undo2 : Trash2}
                        label={mass.replaced ? 'Volver a misa dominical' : 'Quitar esta misa'}
                        onClick={() => onRemove(mass)}
                        className="-mr-2 hover:bg-brand-200/50"
                    />
                ) : (
                    <IconButton
                        icon={Star}
                        label="Convertir en misa solemne"
                        onClick={() => onConvert(mass)}
                        className="-mr-2 text-zinc-500"
                    />
                )}
            </div>

            <LiturgyLabel date={mass.date} color={getMassColor(mass)} className="mb-2" />

            {mass.everyone ? (
                <p className="mt-1 flex items-center gap-2 text-[15px] font-medium">
                    <Users size={18} aria-hidden="true" className="text-brand-700" />
                    Todos los acólitos ({mass.team.length})
                </p>
            ) : (
                <div className="mt-1 grid gap-x-4 gap-y-2 min-[420px]:grid-cols-2">
                    <Team label="Mayores" people={mass.adultsTeam} missing={mass.missingAdults} inactiveIds={inactiveIds} onChange={(person) => onChangeMember({ mass, person, isAdult: true })} />
                    <Team label="Menores" people={mass.minorsTeam} missing={mass.missingMinors} inactiveIds={inactiveIds} onChange={(person) => onChangeMember({ mass, person, isAdult: false })} />
                </div>
            )}

            {repeated.length > 0 && (
                <p className="mt-3 text-sm text-red-700">
                    También en la misa anterior: {repeated.map((p) => p.name).join(', ')}
                </p>
            )}
        </div>
    </li>
);

MassCard.propTypes = {
    mass: PropTypes.object.isRequired,
    repeated: PropTypes.array.isRequired,
    inactiveIds: PropTypes.array.isRequired, // de esta misa, quienes ya no sirven
    onChangeMember: PropTypes.func.isRequired,
    onConvert: PropTypes.func.isRequired,
    onRemove: PropTypes.func.isRequired,
};
