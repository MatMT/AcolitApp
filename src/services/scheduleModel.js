/**
 * scheduleModel.js
 * Forma en que se guarda un calendario:
 *
 *   { id, createdAt (al confirmar),
 *     participants: [{ id, name, isAdult, late? }],
 *     days: [{ id, date, time, type, title, everyone, adults, minors, acolyteIds, added, replaced }] }
 *
 * - `participants` es una copia del directorio, para que un calendario guardado no cambie
 *   si después se elimina un acólito. `late` marca a quien se sumó con el calendario ya hecho.
 * - `type`: 'ordinaria' (domingo), 'solemne' o 'extra'.
 * - `everyone`: sirven todos; si no, un equipo de `adults` mayores y `minors` menores.
 * - `added`: misa añadida aparte de los domingos.
 * - `replaced`: el domingo original, cuando se convirtió en una misa especial.
 */

import { formatDate, getMonthKey, formatMonth } from './dates.js';
import { createId } from './ids.js';
import { getPersonColors } from './personColors.js';

const TYPE_TITLES = { ordinaria: 'Misa dominical', solemne: 'Misa solemne', extra: 'Misa extra' };

const DAY_DEFAULTS = {
    time: '',
    type: 'ordinaria',
    title: '',
    everyone: false,
    added: false,
    replaced: null,
};

/** Completa los calendarios guardados antes de existir las misas especiales */
export const normalizeSchedule = (schedule) => {
    const adults = schedule.adultRatio ?? 2;
    return {
        ...schedule,
        days: schedule.days.map((day) => ({
            ...DAY_DEFAULTS,
            id: day.date,
            adults,
            minors: 4 - adults,
            ...day,
        })),
    };
};

const toParticipant = ({ id, name, isAdult }) => ({ id, name, isAdult });

export const createSchedule = ({ acolytes, days }) =>
    normalizeSchedule({ id: createId(), participants: acolytes.map(toParticipant), days });

const byDateAndTime = (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time);

/** Misas de un calendario con su equipo resuelto, listas para mostrar o exportar */
export const getMasses = ({ id, participants, days }) => {
    const byId = new Map(participants.map((p) => [p.id, p]));
    return [...days].sort(byDateAndTime).map((day) => {
        const team = day.acolyteIds.map((acolyteId) => byId.get(acolyteId));
        const adultsTeam = team.filter((p) => p.isAdult);
        const minorsTeam = team.filter((p) => !p.isAdult);
        const vacancies = day.everyone ? 0 : Math.max(0, day.adults + day.minors - team.length);
        return {
            ...day,
            scheduleId: id,
            title: day.title || TYPE_TITLES[day.type],
            isSpecial: day.type !== 'ordinaria',
            team,
            adultsTeam,
            minorsTeam,
            // Un puesto cubierto por alguien de la otra categoría no está libre
            missingAdults: Math.min(vacancies, Math.max(0, day.adults - adultsTeam.length)),
            missingMinors: Math.min(vacancies, Math.max(0, day.minors - minorsTeam.length)),
        };
    });
};

/** Misas de varios calendarios, en orden */
export const getAllMasses = (schedules) => schedules.flatMap(getMasses).sort(byDateAndTime);

export const getMonths = (masses) => [...new Set(masses.map((mass) => getMonthKey(mass.date)))];

/** Ej.: "3 ene 2027 – 28 mar 2027". Según los domingos, sin las misas añadidas. */
export const getScheduleTitle = ({ days }) => {
    const dates = days.filter((day) => !day.added).map((day) => day.date).sort();
    const format = (key) => formatDate(key, { day: 'numeric', month: 'short', year: 'numeric' });
    return `${format(dates[0])} – ${format(dates[dates.length - 1])}`;
};

/** Incorpora al calendario a quien vaya a servir y no estuviera, o haya cambiado de categoría */
const addParticipants = (participants, people) => {
    const byId = new Map(participants.map((p) => [p.id, p]));
    people
        .filter((person) => byId.get(person.id)?.isAdult !== person.isAdult)
        .forEach((person) => byId.set(person.id, { ...toParticipant(person), late: true }));
    return [...byId.values()];
};

/** Añade una misa, o sustituye al domingo `replacedId`, incorporando al calendario a quien falte */
export const insertDay = ({ schedule, day, acolytes, replacedId }) => {
    const replaced = schedule.days.find((d) => d.id === replacedId);
    // Si ya era un domingo convertido, el original sigue siendo el primero
    const newDay = replaced
        ? { ...DAY_DEFAULTS, ...day, id: replaced.id, replaced: replaced.replaced ?? replaced }
        : { ...DAY_DEFAULTS, ...day, id: createId(), added: true };

    return {
        ...schedule,
        participants: addParticipants(
            schedule.participants,
            acolytes.filter((a) => newDay.acolyteIds.includes(a.id))
        ),
        days: [...schedule.days.filter((d) => d.id !== replacedId), newDay],
    };
};

/**
 * Cambia a una persona de una misa por otra.
 * Sin `outId` ocupa un puesto libre; sin `person` el puesto se queda libre.
 */
export const replaceMember = ({ schedule, dayId, outId, person }) => ({
    ...schedule,
    participants: person ? addParticipants(schedule.participants, [person]) : schedule.participants,
    days: schedule.days.map((day) => {
        if (day.id !== dayId) return day;
        const incoming = person ? [person.id] : [];
        const acolyteIds = outId
            ? day.acolyteIds.flatMap((id) => (id === outId ? incoming : [id]))
            : [...day.acolyteIds, ...incoming];
        return { ...day, acolyteIds };
    }),
});

/** Domingos de un calendario que todavía se pueden rehacer: los posteriores a hoy */
export const getUpcomingSundays = ({ days }, today) =>
    days.filter((day) => !day.added && day.date > today).sort(byDateAndTime);

/**
 * Borrador que rehace lo que falta de un calendario confirmado. Lo ya pasado no cambia.
 * `replaces` es el calendario al que sustituirá cuando se confirme.
 */
export const createRedo = ({ schedule, days, acolytes, today }) => ({
    id: createId(),
    replaces: schedule.id,
    createdAt: schedule.createdAt,
    participants: addParticipants(schedule.participants, acolytes),
    days: [...schedule.days.filter((day) => day.date <= today), ...days],
});

/** Quita una misa añadida, o devuelve un domingo convertido a como estaba */
export const removeDay = (schedule, dayId) => ({
    ...schedule,
    days: schedule.days.flatMap((day) => {
        if (day.id !== dayId) return [day];
        return day.replaced ? [{ ...DAY_DEFAULTS, ...day.replaced }] : [];
    }),
});

/**
 * Lo que se exporta: un título, las misas y cuántas veces sirve cada quien en ellas.
 * @param {Array} schedules - Calendarios de los que salen las misas
 * @param {Array} directory - Acólitos actuales, que fijan el color de cada persona
 */
export const createExportScope = ({ title, masses, schedules, directory = [] }) => {
    const scheduleIds = new Set(masses.map((mass) => mass.scheduleId));
    const people = new Map(
        schedules.filter((s) => scheduleIds.has(s.id)).flatMap((s) => s.participants).map((p) => [p.id, p])
    );
    return {
        title,
        masses,
        months: getMonths(masses),
        colors: getPersonColors(directory, schedules.flatMap((s) => s.participants)),
        participations: [...people.values()].map((p) => ({
            ...p,
            participations: masses.filter((mass) => mass.acolyteIds.includes(p.id)).length,
        })),
    };
};

/** Opciones de exportación: cada mes y cada período confirmado */
export const getExportScopes = (schedules) => {
    const masses = getAllMasses(schedules);
    return {
        months: getMonths(masses).map((month) => ({
            value: month,
            label: formatMonth(month),
            masses: masses.filter((mass) => getMonthKey(mass.date) === month),
        })),
        periods: [...schedules]
            .sort((a, b) => a.days[0].date.localeCompare(b.days[0].date))
            .map((schedule) => ({
                value: schedule.id,
                label: getScheduleTitle(schedule),
                masses: getMasses(schedule),
            })),
    };
};
