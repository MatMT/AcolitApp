/**
 * dates.js
 * Las fechas se manejan como texto 'YYYY-MM-DD' en hora local, así un domingo
 * nunca cambia de día por la zona horaria. Ese formato también se ordena solo.
 */

export const toDateKey = (date) =>
    [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-');

export const fromDateKey = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return new Date(year, month - 1, day);
};

export const addDays = (key, days) => {
    const date = fromDateKey(key);
    date.setDate(date.getDate() + days);
    return toDateKey(date);
};

export const addMonths = (key, months) => {
    const date = fromDateKey(key);
    date.setMonth(date.getMonth() + months);
    return toDateKey(date);
};

/** Días entre dos fechas. En UTC para que el cambio de hora no altere la cuenta. */
export const daysBetween = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;

export const getMonthKey = (key) => key.slice(0, 7);

/** Domingos entre dos fechas, ambas incluidas */
export const getSundays = (from, to) => {
    const sundays = [];
    let key = addDays(from, (7 - fromDateKey(from).getDay()) % 7);
    while (key <= to) {
        sundays.push(key);
        key = addDays(key, 7);
    }
    return sundays;
};

export const formatDate = (key, options) => fromDateKey(key).toLocaleDateString('es-ES', options);

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Ej.: "Enero de 2027" */
export const formatMonth = (monthKey) =>
    capitalize(formatDate(`${monthKey}-01`, { month: 'long', year: 'numeric' }));

/** Ej.: "Domingo" */
export const formatWeekday = (key) => capitalize(formatDate(key, { weekday: 'long' }));
