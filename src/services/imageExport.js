/** Calendario como imagen PNG. Devuelve un Blob. */

import { createCalendarLayout, PAGE_WIDTH, POINT } from './calendarLayout.js';

const PIXELS_PER_MM = 8;
const MAX_PIXELS = 16000000; // los iPhone no admiten imágenes más grandes

const setFont = (context, size, bold, scale) => {
    context.font = `${bold ? 'bold ' : ''}${size * POINT * scale}px Helvetica, Arial, sans-serif`;
};

const drawItem = (context, item, scale) => {
    const at = (value) => value * scale;
    if (item.type === 'text') {
        setFont(context, item.size, item.bold, scale);
        context.fillStyle = item.color;
        context.fillText(item.text, at(item.x), at(item.y));
        return;
    }
    context.beginPath();
    if (item.type === 'line') {
        context.moveTo(at(item.x1), at(item.y1));
        context.lineTo(at(item.x2), at(item.y2));
        context.strokeStyle = item.color;
        context.lineWidth = at(item.width);
        context.stroke();
        return;
    }
    const box = [at(item.x), at(item.y), at(item.w), at(item.h)];
    if (context.roundRect) context.roundRect(...box, at(item.radius));
    else context.rect(...box);
    context.fillStyle = item.fill;
    context.fill();
    if (item.stroke) {
        context.strokeStyle = item.stroke;
        context.lineWidth = at(0.3);
        context.stroke();
    }
};

export const createCalendarImage = (scope, format) => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const measure = (text, size, bold) => {
        setFont(context, size, bold, PIXELS_PER_MM);
        return context.measureText(text).width / PIXELS_PER_MM;
    };
    const [page] = createCalendarLayout({ scope, format, measure });

    const scale = Math.min(PIXELS_PER_MM, Math.sqrt(MAX_PIXELS / (PAGE_WIDTH * page.height)));
    canvas.width = Math.floor(PAGE_WIDTH * scale);
    canvas.height = Math.floor(page.height * scale);
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, canvas.width, canvas.height);
    page.items.forEach((item) => drawItem(context, item, scale));

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen'))), 'image/png');
    });
};
