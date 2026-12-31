/**
 * personColors.js
 * Un color por persona, para reconocerla de un vistazo en los calendarios exportados.
 */

/** Primero los tonos claros y luego los intensos: [fondo, texto] */
export const PALETTE = [
    ['#A9D2FA', '#0B3C8C'], ['#FFC580', '#6B2C00'], ['#A5E0AB', '#154F1A'], ['#F9AACD', '#7A0C46'],
    ['#FFF07A', '#574500'], ['#CBB2F3', '#43128A'], ['#7FDDD5', '#00453F'], ['#FF9F94', '#6E0B0B'],
    ['#CFC9C2', '#2E2A26'], ['#BFDB52', '#33420A'], ['#1F4E9E', '#FFFFFF'], ['#7A4A2B', '#FFFFFF'],
    ['#2B7A4B', '#FFFFFF'], ['#B0246E', '#FFFFFF'], ['#6A3FA8', '#FFFFFF'], ['#00727A', '#FFFFFF'],
    ['#B52A2A', '#FFFFFF'], ['#4A5562', '#FFFFFF'], ['#6B6A12', '#FFFFFF'], ['#B04A08', '#FFFFFF'],
].map(([fill, ink]) => ({ fill, ink }));

/**
 * Color de cada persona según su lugar en el directorio, para que sea el mismo en todos los
 * calendarios. Quien ya no está en el directorio toma los siguientes. Si hay más personas
 * que colores, se repiten.
 * @returns {Map<string, { fill: string, ink: string }>}
 */
export const getPersonColors = (directory, participants) => {
    const ids = [...new Set([...directory, ...participants].map((person) => person.id))];
    return new Map(ids.map((id, index) => [id, PALETTE[index % PALETTE.length]]));
};
