/**
 * pdfExport.js
 * Documentos PDF. Devuelven un Blob; descargar o compartir es cosa de quien llama.
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate, formatMonth, formatWeekday, getMonthKey } from './dates.js';

const GREEN = [24, 86, 58];
const GREEN_TINT = [234, 243, 238];
const GOLD = [168, 118, 0];
const GOLD_TINT = [253, 246, 227];
const INK = [31, 36, 33];
const MUTED = [107, 114, 110];
const LINE = [217, 223, 219];

const MARGIN = 16;

const createDocument = (title, subtitle) => {
    const doc = new jsPDF({ format: 'letter' });
    doc.setProperties({ title: `Acólitos: ${title}` });
    const right = doc.internal.pageSize.getWidth() - MARGIN;
    doc.setFont('helvetica', 'bold').setFontSize(22).setTextColor(...GREEN);
    doc.text(title, MARGIN, 24);
    doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...MUTED);
    doc.text(subtitle, MARGIN, 31);
    doc.setDrawColor(...GREEN).setLineWidth(0.8).line(MARGIN, 36, right, 36);
    return doc;
};

const addPageNumbers = (doc) => {
    const pages = doc.getNumberOfPages();
    const right = doc.internal.pageSize.getWidth() - MARGIN;
    const bottom = doc.internal.pageSize.getHeight() - 10;
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...MUTED);
        doc.text(`Generado el ${new Date().toLocaleDateString('es-ES', { dateStyle: 'long' })}`, MARGIN, bottom);
        if (pages > 1) doc.text(`Página ${page} de ${pages}`, right, bottom, { align: 'right' });
    }
};

const nameList = (people, missing) =>
    [...people.map((p) => p.name), missing > 0 && `(${missing > 1 ? 'faltan' : 'falta'} ${missing})`].filter(Boolean).join('\n');

const createMassRow = (mass) => {
    const fill = mass.isSpecial ? { fillColor: GOLD_TINT } : {};
    const date = {
        content: `${formatDate(mass.date, { day: 'numeric' })}\n${formatWeekday(mass.date)}`,
        styles: { ...fill, textColor: MUTED },
        mass,
    };
    const title = {
        content: [mass.title, mass.time].filter(Boolean).join('\n'),
        styles: { ...fill, ...(mass.isSpecial ? { textColor: GOLD, fontStyle: 'bold' } : { textColor: MUTED }) },
    };
    if (mass.everyone) {
        return [date, title, { content: 'Todos los acólitos', colSpan: 2, styles: { ...fill, fontStyle: 'bold' } }];
    }
    return [
        date,
        title,
        { content: nameList(mass.adultsTeam, mass.missingAdults), styles: fill },
        { content: nameList(mass.minorsTeam, mass.missingMinors), styles: fill },
    ];
};

/** Día grande y, debajo, el día de la semana */
const drawDate = (doc, { cell }, scale) => {
    const { mass } = cell.raw;
    const x = cell.x + 4;
    const y = cell.y + 3 + 5.5 * scale;
    doc.setFont('helvetica', 'bold').setFontSize(17 * scale).setTextColor(...(mass.isSpecial ? GOLD : GREEN));
    doc.text(formatDate(mass.date, { day: 'numeric' }), x, y);
    doc.setFont('helvetica', 'normal').setFontSize(8.5 * scale).setTextColor(...MUTED);
    doc.text(formatWeekday(mass.date), x, y + 4.5 * scale);
};

/** Calendario de misas. Un solo mes usa letra más grande, para poder colgarlo impreso. */
export const createCalendarPDF = ({ title, masses, months }) => {
    const isSingleMonth = months.length === 1;
    const scale = isSingleMonth ? 1.15 : 1;
    const doc = createDocument(title, `Calendario de acólitos, ${masses.length} ${masses.length === 1 ? 'misa' : 'misas'}`);
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 43;

    months.forEach((month) => {
        if (!isSingleMonth) {
            // El nombre del mes no se queda solo al final de la página
            if (y > pageHeight - 70) {
                doc.addPage();
                y = 20;
            }
            doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(...INK);
            doc.text(formatMonth(month), MARGIN, y + 4);
            y += 8;
        }
        autoTable(doc, {
            startY: y,
            margin: { left: MARGIN, right: MARGIN, top: 18, bottom: 18 },
            head: [['Fecha', 'Misa', 'Mayores', 'Menores']],
            body: masses.filter((mass) => getMonthKey(mass.date) === month).map(createMassRow),
            theme: 'plain',
            rowPageBreak: 'avoid',
            styles: {
                font: 'helvetica',
                fontSize: 10 * scale,
                textColor: INK,
                cellPadding: { top: 3, bottom: 3, left: 4, right: 3 },
                lineColor: LINE,
                lineWidth: { bottom: 0.2 },
                minCellHeight: 15 * scale,
            },
            headStyles: {
                fillColor: GREEN_TINT,
                textColor: GREEN,
                fontStyle: 'bold',
                fontSize: 9 * scale,
                minCellHeight: 0,
                cellPadding: { top: 2, bottom: 2, left: 4, right: 3 },
            },
            columnStyles: { 0: { cellWidth: 25 }, 1: { cellWidth: 38 } },
            // La celda de fecha se dibuja a mano
            willDrawCell: (data) => {
                if (data.section === 'body' && data.column.index === 0) data.cell.text = [];
            },
            didDrawCell: (data) => {
                if (data.section === 'body' && data.column.index === 0) drawDate(doc, data, scale);
            },
        });
        y = doc.lastAutoTable.finalY + 12;
    });

    addPageNumbers(doc);
    return doc.output('blob');
};

/** Cuántas veces sirve cada acólito, con una barra para comparar */
export const createParticipationPDF = ({ title, participations }) => {
    const total = participations.reduce((sum, p) => sum + p.participations, 0);
    const max = Math.max(1, ...participations.map((p) => p.participations));
    const doc = createDocument('Participaciones', `${title}, ${total} turnos en total`);
    let y = 43;

    [
        ['Mayores', participations.filter((p) => p.isAdult)],
        ['Menores', participations.filter((p) => !p.isAdult)],
    ]
        .filter(([, people]) => people.length > 0)
        .forEach(([label, people]) => {
            autoTable(doc, {
                startY: y,
                margin: { left: MARGIN, right: MARGIN, top: 18, bottom: 18 },
                head: [[label, 'Turnos', '']],
                body: [...people]
                    .sort((a, b) => b.participations - a.participations || a.name.localeCompare(b.name, 'es'))
                    .map((p) => [p.name, p.participations, '']),
                theme: 'plain',
                styles: {
                    font: 'helvetica',
                    fontSize: 10,
                    textColor: INK,
                    cellPadding: { top: 2, bottom: 2, left: 4, right: 3 },
                    lineColor: LINE,
                    lineWidth: { bottom: 0.2 },
                },
                headStyles: { fillColor: GREEN_TINT, textColor: GREEN, fontStyle: 'bold' },
                columnStyles: { 1: { cellWidth: 22, halign: 'right', fontStyle: 'bold' }, 2: { cellWidth: 72 } },
                didParseCell: (data) => {
                    if (data.section === 'head' && data.column.index === 1) data.cell.styles.halign = 'right';
                },
                didDrawCell: ({ section, column, row, cell }) => {
                    if (section !== 'body' || column.index !== 2 || row.raw[1] === 0) return;
                    doc.setFillColor(...GREEN);
                    doc.rect(cell.x + 4, cell.y + cell.height / 2 - 1.25, ((cell.width - 8) * row.raw[1]) / max, 2.5, 'F');
                },
            });
            y = doc.lastAutoTable.finalY + 10;
        });

    addPageNumbers(doc);
    return doc.output('blob');
};
