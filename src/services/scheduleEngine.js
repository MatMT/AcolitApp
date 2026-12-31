/**
 * scheduleEngine.js
 * Algoritmo puro de asignación de acólitos. Sin dependencias de React.
 *
 * Trabaja con personas de la forma:
 *   { id, isAdult, load, served: ['YYYY-MM-DD'] }
 * donde `load` es la carga acumulada y `served` las fechas en que ya sirven.
 */

import { addMonths, daysBetween, getMonthKey, getSundays } from './dates.js';

/** A partir de estos días sin servir, todos cuentan como igual de descansados */
const FULL_REST_DAYS = 8;

/** Fisher-Yates: devuelve una copia mezclada */
const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

/**
 * Ordena de más a menos indicado para servir en una fecha:
 *   1. Más días de descanso respecto a su turno más cercano, anterior o posterior
 *   2. No sirve en otra misa del mismo mes
 *   3. Menos carga acumulada
 * Los empates conservan el orden recibido.
 */
export const rankForDate = (people, date) => {
    const month = getMonthKey(date);
    return people
        .map((person) => ({
            person,
            rest: Math.min(FULL_REST_DAYS, ...person.served.map((served) => daysBetween(served, date))),
            servesThisMonth: person.served.some((served) => getMonthKey(served) === month),
        }))
        .sort(
            (a, b) =>
                b.rest - a.rest ||
                a.servesThisMonth - b.servesThisMonth ||
                a.person.load - b.person.load
        )
        .map(({ person }) => person);
};

/**
 * Elige el equipo de una misa. Los mayores van primero.
 * @param {Array}   params.fixedIds - Personas que deben estar, hasta llenar los puestos de su categoría
 * @param {boolean} params.fillShortage - Si falta gente de una categoría, cubrir con la otra
 * @returns {string[]} IDs del equipo
 */
export const pickTeam = ({ people, date, adults, minors, fixedIds = [], fillShortage = true }) => {
    const ranked = rankForDate(shuffle(people), date); // los empates, al azar
    const isFixed = (person) => fixedIds.includes(person.id);
    const pickCategory = (isAdult, seats) => {
        const candidates = ranked.filter((person) => person.isAdult === isAdult);
        return [...candidates.filter(isFixed), ...candidates.filter((p) => !isFixed(p))].slice(0, seats);
    };

    const team = [...pickCategory(true, adults), ...pickCategory(false, minors)];
    const missing = adults + minors - team.length;
    if (fillShortage && missing > 0) {
        team.push(...ranked.filter((person) => !team.includes(person)).slice(0, missing));
    }
    return team.sort((a, b) => b.isAdult - a.isAdult).map((person) => person.id);
};

/** Suma misas ya asignadas a la carga y a las fechas de cada persona, sin modificar el original */
export const addCommitments = (people, days) => {
    // Cuando sirven todos, la misa no distingue a nadie: ni carga ni descanso
    const teamDays = days.filter((day) => !day.everyone);
    return people.map((person) => {
        const served = teamDays.filter((day) => day.acolyteIds.includes(person.id)).map((day) => day.date);
        return { ...person, load: person.load + served.length, served: [...person.served, ...served] };
    });
};

/**
 * Genera las misas de un período: todos los domingos más las misas especiales ya añadidas.
 * @param {string} params.endDate - Último día del período; sin indicarlo, se cuentan `months` meses
 * @param {Array} params.initialTeam - IDs fijados para el primer domingo (opcional)
 * @param {Array} params.specials - Misas añadidas o domingos convertidos, a los que se busca equipo
 * @returns {Array} Misas en orden cronológico
 */
export const generateDays = ({
    people,
    startDate,
    months,
    endDate = addMonths(startDate, months),
    adults,
    minors,
    initialTeam = [],
    specials = [],
    fillShortage = true,
}) => {
    const sundays = getSundays(startDate, endDate);
    if (sundays.length === 0) return [];

    const added = specials.filter((day) => day.added);
    const converted = new Map(specials.filter((day) => day.replaced).map((day) => [day.date, day]));
    const pending = [
        ...sundays.map((date) => ({ id: date, date, type: 'ordinaria', adults, minors })),
        ...added,
    ].sort((a, b) => a.date.localeCompare(b.date));

    const everyoneIds = people.map((person) => person.id);
    let working = people;

    return pending.map((day) => {
        const pick = (seats, fixedIds) =>
            seats.everyone
                ? everyoneIds
                : pickTeam({
                      people: working,
                      date: day.date,
                      adults: seats.adults,
                      minors: seats.minors,
                      fixedIds,
                      fillShortage,
                  });

        let result = { ...day, acolyteIds: pick(day, day.date === sundays[0] && !day.added ? initialTeam : []) };
        const conversion = !day.added && converted.get(day.date);
        if (conversion) {
            result = { ...conversion, acolyteIds: pick(conversion, result.acolyteIds), replaced: result };
        }
        working = addCommitments(working, [result]);
        return result;
    });
};

/** Turnos que le tocarían a cada persona en un período */
export const calculateExpectedParticipations = ({ acolytes, startDate, months, adults, minors }) => {
    const sundays = getSundays(startDate, addMonths(startDate, months)).length;
    const adultsCount = acolytes.filter((a) => a.isAdult).length;
    const minorsCount = acolytes.length - adultsCount;
    const perPerson = (seats, count) => (count > 0 ? Math.round((sundays * seats * 10) / count) / 10 : 0);
    return {
        sundays,
        adultsCount,
        minorsCount,
        perAdult: perPerson(adults, adultsCount),
        perMinor: perPerson(minors, minorsCount),
    };
};
