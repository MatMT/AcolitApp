/**
 * pdfExport.js
 * Documentos PDF. Devuelven un Blob; descargar o compartir es cosa de quien llama.
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createCalendarLayout } from './calendarLayout.js';

const GREEN = [24, 86, 58];
const GREEN_TINT = [234, 243, 238];
const INK = [31, 36, 33];
const MUTED = [107, 114, 110];
const LINE = [217, 223, 219];

const MARGIN = 14;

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

const drawItem = (doc, item) => {
    if (item.type === 'text') {
        doc.setFont('helvetica', item.bold ? 'bold' : 'normal').setFontSize(item.size).setTextColor(item.color);
        doc.text(item.text, item.x, item.y);
    } else if (item.type === 'line') {
        doc.setDrawColor(item.color).setLineWidth(item.width).line(item.x1, item.y1, item.x2, item.y2);
    } else {
        doc.setFillColor(item.fill);
        if (item.stroke) doc.setDrawColor(item.stroke).setLineWidth(0.3);
        doc.roundedRect(item.x, item.y, item.w, item.h, item.radius, item.radius, item.stroke ? 'FD' : 'F');
    }
};

/** Calendario de misas, en lista o en tarjetas */
export const createCalendarPDF = (scope, format) => {
    const doc = new jsPDF({ format: 'letter' });
    doc.setProperties({ title: `Acólitos: ${scope.title}` });
    const measure = (text, size, bold) => {
        doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);
        return doc.getTextWidth(text);
    };
    createCalendarLayout({ scope, format, measure, pageHeight: doc.internal.pageSize.getHeight() }).forEach((page, index) => {
        if (index > 0) doc.addPage();
        page.items.forEach((item) => drawItem(doc, item));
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
