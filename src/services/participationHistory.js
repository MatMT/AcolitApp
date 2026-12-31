/**
 * participationHistory.js
 * El historial no se guarda: se calcula a partir de los calendarios confirmados.
 * Así, eliminar un calendario descuenta sus turnos sin tener que ajustar nada.
 */

import { addDays, toDateKey } from './dates.js';

/** Contadores de versiones antiguas: se ignoran los valores corruptos */
const sanitize = (v) => (Number.isFinite(v) && v >= 0 && v <= 1000 ? Math.floor(v) : 0);

const average = (values) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0);

/** Turnos y categoría de cada persona en un calendario, sin las misas en que sirven todos */
const getTurns = ({ participants, days }) => {
    const teamDays = days.filter((day) => !day.everyone);
    return participants.map((p) => ({
        ...p,
        turns: teamDays.filter((day) => day.acolyteIds.includes(p.id)).length,
    }));
};

/**
 * Carga que aporta un bloque de turnos a una persona. Quien no estaba desde el principio,
 * o cambió de categoría, parte al menos de la media de su grupo: así no se le asignan
 * turnos de más para "alcanzar" a los demás.
 */
const getLoad = (turns, { id, isAdult }) => {
    const own = turns.find((p) => p.id === id);
    if (own && own.isAdult === isAdult && !own.late) return own.turns;
    const group = turns.filter((p) => p.isAdult === isAdult && !p.late && p.id !== id);
    return Math.max(own?.turns ?? 0, average(group.map((p) => p.turns)));
};

/**
 * Situación de cada acólito del directorio.
 * @param {Array}  params.initialParticipations - Contadores heredados de versiones antiguas
 * @param {string|null} params.countSince - Último reinicio (ISO); lo confirmado antes no suma
 * @returns {Array} Los mismos acólitos más { participations, load, served }
 *   `participations` son los turnos reales; `load`, la carga con la que se equilibra.
 */
export const calculateHistory = ({ acolytes, schedules, initialParticipations, countSince }) => {
    const counted = schedules.filter((schedule) => !countSince || schedule.createdAt > countSince);
    const initial = countSince
        ? []
        : initialParticipations.map((p) => ({ ...p, turns: sanitize(p.participations) }));
    const blocks = [initial, ...counted.map(getTurns)];
    const countedDays = counted.flatMap((schedule) => schedule.days);
    const teamDays = schedules.flatMap((schedule) => schedule.days).filter((day) => !day.everyone);

    return acolytes.map(({ id, isAdult, ...data }) => ({
        ...data,
        id,
        isAdult,
        participations:
            (initial.find((p) => p.id === id)?.turns ?? 0) +
            countedDays.filter((day) => day.acolyteIds.includes(id)).length,
        load: blocks.reduce((sum, turns) => sum + getLoad(turns, { id, isAdult }), 0),
        served: teamDays.filter((day) => day.acolyteIds.includes(id)).map((day) => day.date),
    }));
};

/**
 * Dónde empieza el siguiente calendario: hoy, o el día después del último domingo confirmado.
 * `lastConfirmedDate` solo se informa cuando desplaza el inicio.
 */
export const getNextPeriod = (schedules, today = toDateKey(new Date())) => {
    const lastSunday = schedules
        .flatMap((schedule) => schedule.days)
        .filter((day) => !day.added)
        .reduce((last, day) => (day.date > last ? day.date : last), '');
    if (lastSunday < today) return { startDate: today, lastConfirmedDate: null };
    return { startDate: addDays(lastSunday, 1), lastConfirmedDate: lastSunday };
};
