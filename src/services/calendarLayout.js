/**
 * calendarLayout.js
 * Decide dónde va cada cosa en el calendario exportado, sin dibujarla. Devuelve páginas con
 * rectángulos, líneas y textos, que luego pinta el PDF o la imagen: así ambos salen iguales.
 *
 * Medidas en milímetros y letra en puntos. `y` en los textos es la línea base.
 */

import { formatDate, formatMonth, formatWeekday, getMonthKey } from './dates.js';

export const PAGE_WIDTH = 215.9; // carta
export const POINT = 0.3528; // milímetros por punto

const GREEN = '#18563A';
const GOLD = '#8A6100';
const INK = '#1F2421';
const MUTED = '#5F6762';
const LINE = '#D9DFDB';
const EMPTY = { fill: '#FFFFFF', ink: '#B42318', stroke: '#E4A29B' };
const EVERYONE = { fill: '#FDF6E3', ink: GOLD, stroke: '#ECD79A' };

const MARGIN = 14;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const GAP = 1.4;

const lineHeight = (size) => size * POINT * 1.2;

/** Parte un texto en líneas que caben en `width` */
const wrap = (text, width, size, bold, measure) => {
    const lines = [];
    text.split(' ').forEach((word) => {
        const candidate = lines.length ? `${lines.at(-1)} ${word}` : word;
        if (lines.length && measure(candidate, size, bold) <= width) lines[lines.length - 1] = candidate;
        else lines.push(word);
    });
    return lines;
};

/** Lo que va en los puestos de una misa: cada persona con su color, y los huecos */
const getCells = (mass, colors) => {
    if (mass.everyone) return [{ text: 'Todos los acólitos', ...EVERYONE }];
    const missing = mass.missingAdults + mass.missingMinors;
    return [
        ...[...mass.adultsTeam, ...mass.minorsTeam].map((person) => ({ text: person.name, ...colors.get(person.id) })),
        ...(missing > 0 ? [{ text: missing === 1 ? 'Falta 1' : `Faltan ${missing}`, ...EMPTY }] : []),
    ];
};

/** Celda de color con un nombre. Su altura depende de cuántas líneas ocupe. */
const createCell = ({ text, fill, ink, stroke }, width, size, measure) => {
    const lines = wrap(text, width - 5, size, true, measure);
    const height = lines.length * lineHeight(size) + 3;
    return {
        height,
        draw: (x, y, fullHeight = height) => [
            { type: 'rect', x, y, w: width, h: fullHeight, fill, stroke, radius: 1.2 },
            ...lines.map((line, i) => ({
                type: 'text',
                x: x + 2.5,
                y: y + 1.5 + size * POINT * 0.95 + i * lineHeight(size),
                text: line,
                size,
                bold: true,
                color: ink,
            })),
        ],
    };
};

/** Día grande con el día de la semana al lado y, si la misa es especial, su nombre y hora */
const createDate = (mass, width, size, measure) => {
    const numberSize = size * 2;
    const indent = numberSize * POINT * 1.5;
    const details = [
        ...(mass.isSpecial ? wrap(mass.title, width - indent, size * 0.9, true, measure) : []),
        ...(mass.time ? [mass.time] : []),
    ];
    const color = mass.isSpecial ? GOLD : GREEN;
    const baseline = numberSize * POINT * 0.78;
    // Sin detalles, el día de la semana se alinea con la base del número
    const first = details.length ? size * POINT * 0.85 : baseline;
    return {
        height: Math.max(numberSize * POINT, first + details.length * lineHeight(size) + 1),
        draw: (x, y) => [
            { type: 'text', x, y: y + baseline, text: formatDate(mass.date, { day: 'numeric' }), size: numberSize, bold: true, color },
            { type: 'text', x: x + indent, y: y + first, text: formatWeekday(mass.date), size, color: MUTED },
            ...details.map((text, i) => ({
                type: 'text', x: x + indent, y: y + first + (i + 1) * lineHeight(size), text, size: size * 0.9, bold: true, color,
            })),
        ],
    };
};

const chunk = (items, size) =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Una fila por misa: la fecha a la izquierda y las personas al lado */
const createListBlocks = ({ masses, colors, size, measure }) => {
    const dateWidth = 46;
    const teams = masses.filter((mass) => !mass.everyone).map((mass) => getCells(mass, colors).length);
    const columns = Math.min(4, Math.max(2, ...teams));
    const cellWidth = (WIDTH - dateWidth - GAP * (columns - 1)) / columns;

    return masses.map((mass) => {
        const date = createDate(mass, dateWidth - 4, size, measure);
        const width = mass.everyone ? WIDTH - dateWidth : cellWidth;
        const rows = chunk(getCells(mass, colors).map((cell) => createCell(cell, width, size, measure)), columns).map(
            (cells) => ({ cells, height: Math.max(9, ...cells.map((cell) => cell.height)) })
        );
        const teamHeight = rows.reduce((sum, row) => sum + row.height + GAP, -GAP);
        const height = Math.max(date.height, teamHeight) + 4;
        return {
            height,
            draw: (y) => {
                let rowY = y + 2;
                const team = rows.flatMap((row) => {
                    const items = row.cells.flatMap((cell, i) => cell.draw(MARGIN + dateWidth + i * (width + GAP), rowY, row.height));
                    rowY += row.height + GAP;
                    return items;
                });
                return [
                    ...date.draw(MARGIN + 1, y + 2.5),
                    ...team,
                    { type: 'line', x1: MARGIN, y1: y + height, x2: MARGIN + WIDTH, y2: y + height, color: LINE, width: 0.2 },
                ];
            },
        };
    });
};

/** Una tarjeta por misa, en columnas, como un calendario que solo tiene los días con misa */
const createCalendarBlocks = ({ masses, colors, size, measure, isSingleMonth }) => {
    const columns = isSingleMonth && masses.length === 4 ? 2 : 3;
    const gap = 4;
    const padding = 3;
    const width = (WIDTH - gap * (columns - 1)) / columns;
    const cards = masses.map((mass) => {
        const date = createDate(mass, width - padding * 2, size * 1.1, measure);
        const cells = getCells(mass, colors).map((cell) => createCell(cell, width - padding * 2, size, measure));
        return {
            mass,
            date,
            cells,
            height: padding * 2 + date.height + 2 + cells.reduce((sum, cell) => sum + cell.height + GAP, -GAP),
        };
    });

    return chunk(cards, columns).map((row) => {
        const height = Math.max(...row.map((card) => card.height));
        return {
            height: height + gap,
            draw: (y) =>
                row.flatMap(({ mass, date, cells }, column) => {
                    const x = MARGIN + column * (width + gap);
                    let cellY = y + padding + date.height + 2;
                    return [
                        { type: 'rect', x, y, w: width, h: height, fill: '#FFFFFF', stroke: mass.isSpecial ? '#D9B64F' : LINE, radius: 2.5 },
                        ...date.draw(x + padding + 0.5, y + padding),
                        ...cells.flatMap((cell) => {
                            const items = cell.draw(x + padding, cellY);
                            cellY += cell.height + GAP;
                            return items;
                        }),
                    ];
                }),
        };
    });
};

const FORMATS = { list: createListBlocks, calendar: createCalendarBlocks };

/**
 * @param {Object}   params.scope - Lo que devuelve createExportScope
 * @param {string}   params.format - 'list' o 'calendar'
 * @param {Function} params.measure - (texto, puntos, negrita) → ancho en milímetros
 * @param {number}   params.pageHeight - Sin indicarlo, todo va en una sola página tan alta como haga falta
 * @returns {Array} [{ items, height }]
 */
export const createCalendarLayout = ({ scope, format, measure, pageHeight = Infinity }) => {
    const { title, masses, months, colors } = scope;
    const isSingleMonth = months.length === 1;
    const size = isSingleMonth ? 10.5 : 9.5; // un solo mes se suele colgar impreso
    const bottom = pageHeight - 18;

    const pages = [
        {
            items: [
                { type: 'text', x: MARGIN, y: 21, text: title, size: 22, bold: true, color: GREEN },
                { type: 'text', x: MARGIN, y: 28, text: `Calendario de acólitos, ${masses.length} ${masses.length === 1 ? 'misa' : 'misas'}`, size: 10.5, color: MUTED },
                { type: 'line', x1: MARGIN, y1: 32, x2: MARGIN + WIDTH, y2: 32, color: GREEN, width: 0.8 },
            ],
        },
    ];
    let y = 37;
    const breakIfNeeded = (height) => {
        if (y + height <= bottom) return;
        pages.push({ items: [] });
        y = 16;
    };

    months.forEach((month) => {
        const blocks = FORMATS[format]({
            masses: masses.filter((mass) => getMonthKey(mass.date) === month),
            colors,
            size,
            measure,
            isSingleMonth,
        });
        if (!isSingleMonth) {
            breakIfNeeded(9 + blocks[0].height); // el nombre del mes no se queda solo al final
            pages.at(-1).items.push({ type: 'text', x: MARGIN, y: y + 5, text: formatMonth(month), size: 13, bold: true, color: INK });
            y += 9;
        }
        blocks.forEach((block) => {
            breakIfNeeded(block.height);
            pages.at(-1).items.push(...block.draw(y));
            y += block.height;
        });
        y += 5;
    });

    return pages.map((page) => ({ ...page, height: Number.isFinite(pageHeight) ? pageHeight : y + 5 }));
};
