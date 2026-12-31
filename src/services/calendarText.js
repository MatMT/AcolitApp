import { formatDate, formatWeekday } from './dates.js';

const names = (people) => people.map((p) => p.name).join(', ');

/** Calendario en texto plano, para pegar en un mensaje */
export const createCalendarText = ({ title, masses }) => {
    const blocks = masses.map((mass) => {
        const date = `${formatWeekday(mass.date)} ${formatDate(mass.date, { day: 'numeric', month: 'long' })}`;
        const details = [mass.isSpecial && mass.title, mass.time].filter(Boolean).join(', ');
        return [
            details ? `${date} (${details})` : date,
            ...(mass.everyone
                ? ['Todos los acólitos']
                : [
                      mass.adultsTeam.length > 0 && `Mayores: ${names(mass.adultsTeam)}`,
                      mass.minorsTeam.length > 0 && `Menores: ${names(mass.minorsTeam)}`,
                  ].filter(Boolean)),
        ].join('\n');
    });
    return [`Acólitos: ${title}`, ...blocks].join('\n\n');
};
