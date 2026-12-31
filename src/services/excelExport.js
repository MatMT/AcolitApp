/**
 * excelExport.js
 * Libro de Excel: una hoja por mes y otra con las participaciones. Devuelve un Blob.
 */

import ExcelJS from 'exceljs';
import { formatMonth, getMonthKey } from './dates.js';

const GREEN = 'FF18563A';
const GREEN_TINT = 'FFEAF3EE';
const GOLD = 'FF8A6100';
const GOLD_TINT = 'FFFDF6E3';
const LINE = 'FFD9DFDB';
const FONT = { name: 'Calibri', size: 11 };
const DATE_FORMAT = '[$-C0A]dddd, d mmmm';

const solid = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

/** Excel no guarda zona horaria: la fecha se escribe en UTC para que no se mueva de día */
const toExcelDate = (key) => new Date(`${key}T00:00:00Z`);

const addTitle = (sheet, title, columns) => {
    sheet.mergeCells(1, 1, 1, columns);
    const cell = sheet.getCell(1, 1);
    cell.value = title;
    cell.font = { ...FONT, size: 18, bold: true, color: { argb: GREEN } };
    cell.alignment = { vertical: 'middle' };
    sheet.getRow(1).height = 34;
};

const addHeader = (sheet, labels) => {
    const row = sheet.getRow(2);
    row.values = labels;
    row.height = 24;
    row.eachCell((cell) => {
        cell.font = { ...FONT, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = solid(GREEN);
        cell.alignment = { vertical: 'middle' };
    });
};

const styleRow = (row, columns, { fill, height = 22 } = {}) => {
    row.height = height;
    for (let column = 1; column <= columns; column++) {
        const cell = row.getCell(column);
        cell.font = { ...FONT, ...cell.font };
        cell.border = { bottom: { style: 'thin', color: { argb: LINE } } };
        cell.alignment = { vertical: 'middle', wrapText: true, ...cell.alignment };
        if (fill) cell.fill = solid(fill);
    }
};

const createSheet = (workbook, name, widths, orientation) => {
    const sheet = workbook.addWorksheet(name, {
        views: [{ state: 'frozen', ySplit: 2, showGridLines: false }],
        pageSetup: { paperSize: 1, orientation, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:2' },
    });
    sheet.columns = widths.map((width) => ({ width }));
    return sheet;
};

const addMonthSheet = (workbook, month, masses) => {
    const adults = Math.max(0, ...masses.map((mass) => mass.adultsTeam.length * !mass.everyone));
    const minors = Math.max(0, ...masses.map((mass) => mass.minorsTeam.length * !mass.everyone));
    const seats = Math.max(1, adults + minors);
    const columns = 3 + seats;
    const sheet = createSheet(workbook, formatMonth(month), [26, 10, 24, ...Array(seats).fill(26)], 'landscape');

    addTitle(sheet, `Acólitos, ${formatMonth(month).toLowerCase()}`, columns);
    const numbered = (label, count) => Array.from({ length: count }, (_, i) => `${label} ${i + 1}`);
    const teamLabels = [...numbered('Mayor', adults), ...numbered('Menor', minors)];
    addHeader(sheet, ['Fecha', 'Hora', 'Misa', ...(teamLabels.length ? teamLabels : ['Equipo'])]);

    masses.forEach((mass, index) => {
        const row = sheet.getRow(index + 3);
        row.getCell(1).value = toExcelDate(mass.date);
        row.getCell(1).numFmt = DATE_FORMAT;
        row.getCell(1).alignment = { horizontal: 'left' };
        row.getCell(1).font = { bold: true };
        row.getCell(2).value = mass.time;
        row.getCell(3).value = mass.title;
        if (mass.isSpecial) row.getCell(3).font = { bold: true, color: { argb: GOLD } };
        if (mass.everyone) {
            row.getCell(4).value = 'Todos los acólitos';
            row.getCell(4).font = { bold: true };
        } else {
            mass.adultsTeam.forEach((p, i) => (row.getCell(4 + i).value = p.name));
            mass.minorsTeam.forEach((p, i) => (row.getCell(4 + adults + i).value = p.name));
        }
        styleRow(row, columns, { fill: mass.isSpecial ? GOLD_TINT : undefined, height: 34 });
        if (mass.everyone && seats > 1) sheet.mergeCells(row.number, 4, row.number, columns);
    });
};

const addParticipationSheet = (workbook, participations) => {
    const sheet = createSheet(workbook, 'Participaciones', [36, 14, 12], 'portrait');
    addTitle(sheet, 'Participaciones', 3);
    addHeader(sheet, ['Nombre', 'Categoría', 'Turnos']);
    [...participations]
        .sort((a, b) => b.isAdult - a.isAdult || b.participations - a.participations || a.name.localeCompare(b.name, 'es'))
        .forEach((p, index) => {
            const row = sheet.getRow(index + 3);
            row.values = [p.name, p.isAdult ? 'Mayor' : 'Menor', p.participations];
            styleRow(row, 3, { fill: index % 2 ? GREEN_TINT : undefined });
        });
    sheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: participations.length + 2, column: 3 } };
};

export const createCalendarExcel = async ({ title, masses, months, participations }) => {
    const workbook = new ExcelJS.Workbook();
    workbook.title = `Acólitos: ${title}`;
    months.forEach((month) =>
        addMonthSheet(workbook, month, masses.filter((mass) => getMonthKey(mass.date) === month))
    );
    addParticipationSheet(workbook, participations);
    return new Blob([await workbook.xlsx.writeBuffer()], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
};
