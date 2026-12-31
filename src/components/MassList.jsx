import { useState } from 'react';
import PropTypes from 'prop-types';
import { MassCard } from './MassCard';
import { MassForm } from './MassForm';
import { MemberSheet } from './MemberSheet';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { toDateKey } from '../services/dates';

/**
 * Lista de misas con sus acciones.
 * @param {Array} allMasses - Todas las misas en orden, para saber quién repite aunque cambie el mes
 */
export const MassList = ({ masses, allMasses = masses, schedules }) => {
    const { acolytes } = useAcolyteStore();
    const { removeMass } = useScheduleStore();
    const [converting, setConverting] = useState(null);
    const [changing, setChanging] = useState(null); // { mass, person, isAdult }

    const today = toDateKey(new Date());
    const inactiveIds = acolytes.filter((a) => !a.active).map((a) => a.id);

    const findSchedule = (mass) => schedules.find((schedule) => schedule.id === mass.scheduleId);

    const handleRemove = (mass) => {
        const question = mass.replaced
            ? `¿Volver a poner la misa dominical, con su equipo original, en lugar de «${mass.title}»?`
            : `¿Quitar «${mass.title}»? El resto del calendario no cambia.`;
        if (window.confirm(question)) removeMass(findSchedule(mass), mass.id);
    };

    const getRepeated = (mass) => {
        const teamMasses = allMasses.filter((other) => !other.everyone);
        const previous = teamMasses[teamMasses.findIndex((other) => other.id === mass.id && other.scheduleId === mass.scheduleId) - 1];
        if (!previous || mass.everyone) return [];
        return mass.team.filter((person) => previous.acolyteIds.includes(person.id));
    };

    return (
        <>
            <ul className="space-y-3">
                {masses.map((mass) => (
                    <MassCard
                        key={`${mass.scheduleId}-${mass.id}`}
                        mass={mass}
                        repeated={getRepeated(mass)}
                        // En las misas pasadas ya no hay nada que cambiar
                        inactiveIds={mass.date >= today ? inactiveIds : []}
                        onChangeMember={setChanging}
                        onConvert={setConverting}
                        onRemove={handleRemove}
                    />
                ))}
            </ul>
            {changing && (
                <MemberSheet {...changing} schedule={findSchedule(changing.mass)} onClose={() => setChanging(null)} />
            )}
            {converting && (
                <MassForm
                    schedules={schedules}
                    initialDate={converting.date}
                    onClose={() => setConverting(null)}
                />
            )}
        </>
    );
};

MassList.propTypes = {
    masses: PropTypes.array.isRequired,
    allMasses: PropTypes.array,
    schedules: PropTypes.array.isRequired,
};
