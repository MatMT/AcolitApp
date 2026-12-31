/**
 * acolyteModel.js
 * Forma en que se guarda un acólito:
 *
 *   { id, name, isAdult, active, since ('YYYY-MM-DD' o ''), updatedAt (ISO o null) }
 *
 * - `active`: los inactivos conservan su historial, pero no entran en el reparto.
 * - `since`: desde cuándo sirve.
 * - `updatedAt`: última vez que cambió alguno de sus datos.
 */

import { fromDateKey, toDateKey } from './dates.js';
import { createId } from './ids.js';

const MAX_NAME_LENGTH = 100;
const FIELDS = ['name', 'isAdult', 'active', 'since'];

/** Para comparar nombres sin importar acentos, mayúsculas ni espacios de más */
export const simplifyName = (text) =>
    text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/\s+/g, ' ');

/** Completa los acólitos guardados antes de existir el estado y las fechas */
export const normalizeAcolyte = (acolyte) => ({ active: true, since: '', updatedAt: null, ...acolyte });

const cleanName = (name) => name.trim().replace(/\s+/g, ' ');

export const createAcolyte = ({ name, isAdult, active = true, since = '' }) => ({
    id: createId(),
    name: cleanName(name),
    isAdult,
    active,
    since,
    updatedAt: new Date().toISOString(),
});

/** Aplica cambios. Si nada cambia devuelve el mismo objeto, sin tocar la fecha de actualización. */
export const changeAcolyte = (acolyte, changes) => {
    const next = { ...acolyte, ...changes };
    next.name = cleanName(next.name);
    if (FIELDS.every((field) => next[field] === acolyte[field])) return acolyte;
    return { ...next, updatedAt: new Date().toISOString() };
};

export const findByName = (acolytes, name) =>
    acolytes.find((acolyte) => simplifyName(acolyte.name) === simplifyName(name));

const isDateKey = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text) && toDateKey(fromDateKey(text)) === text;

/** Acepta 2025-03-09 y 9/3/2025. Devuelve null si no es una fecha. */
const parseDate = (text) => {
    const [, day, month, year] = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/) ?? [];
    const key = day ? `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` : text;
    return isDateKey(key) ? key : null;
};

// ─── Lista en CSV, o pegada desde Excel ──────────────────────────────────────

const CATEGORIES = { mayor: true, adulto: true, a: true, menor: false, nino: false, n: false, m: false };
const STATES = { activo: true, activa: true, inactivo: false, inactiva: false };
const HEADER = 'Nombre,Apellido,Clasificación,Estado,Sirve desde';

/**
 * Lee una lista. Quien ya está en el directorio, por nombre, se actualiza en vez de duplicarse;
 * las columnas vacías no cambian lo que ya tenía.
 * @returns {{ added: Array, updated: Array, errors: string[] }}
 */
export const parseList = (text, acolytes = []) => {
    const added = [];
    const updated = new Map();
    const errors = [];

    text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, index) => {
        if (!line.trim()) return;
        const [first = '', last = '', category = '', state = '', since = ''] = line.split(/[,;\t]/).map((part) => part.trim());
        if (simplifyName(first) === 'nombre') return;

        const fail = (reason) => errors.push(`Línea ${index + 1}: ${reason}`);
        if (!first || !last) return fail('falta el nombre o el apellido');
        const isAdult = CATEGORIES[simplifyName(category)];
        if (isAdult === undefined) return fail(`clasificación no reconocida "${category}"`);
        const active = STATES[simplifyName(state)];
        if (state && active === undefined) return fail(`estado no reconocido "${state}"`);
        const date = since ? parseDate(since) : '';
        if (date === null) return fail(`fecha no reconocida "${since}"`);

        const name = `${first} ${last}`;
        const changes = { isAdult, ...(state && { active }), ...(date && { since: date }) };
        const addedIndex = added.findIndex((a) => simplifyName(a.name) === simplifyName(name));
        const existing = findByName(acolytes, name);
        if (addedIndex >= 0) {
            added[addedIndex] = changeAcolyte(added[addedIndex], changes);
        } else if (existing) {
            const current = updated.get(existing.id) ?? existing;
            const next = changeAcolyte(current, changes);
            if (next !== current) updated.set(existing.id, next);
        } else {
            added.push(createAcolyte({ name, ...changes }));
        }
    });

    return { added, updated: [...updated.values()], errors };
};

/** Lista en CSV, con el mismo formato que acepta la importación */
export const formatList = (acolytes) => {
    const rows = acolytes.map(({ name, isAdult, active, since }) => {
        const [first, ...last] = name.split(' ');
        return [first, last.join(' '), isAdult ? 'Mayor' : 'Menor', active ? 'Activo' : 'Inactivo', since].join(',');
    });
    return [HEADER, ...rows].join('\n');
};

// ─── Registro por enlace ─────────────────────────────────────────────────────
// Los datos van después de `#`, una parte de la dirección que no se envía al servidor.

const REGISTER_ROUTE = '#registro';
const REQUEST_ROUTE = '#alta?';

/** Enlace del formulario que llena el propio acólito */
export const getRegisterLink = (baseUrl) => `${baseUrl}${REGISTER_ROUTE}`;

/** Enlace que devuelve sus datos a quien administra */
export const getRequestLink = (baseUrl, { name, isAdult, since }) =>
    `${baseUrl}${REQUEST_ROUTE}${new URLSearchParams({
        nombre: cleanName(name),
        categoria: isAdult ? 'mayor' : 'menor',
        ...(since && { desde: since }),
    })}`;

export const isRegisterRoute = (hash) => hash === REGISTER_ROUTE;

/** Lee una solicitud de alta. Viene de fuera, así que se comprueba todo. Devuelve null si no es válida. */
export const parseRequest = (hash) => {
    if (!hash.startsWith(REQUEST_ROUTE)) return null;
    const params = new URLSearchParams(hash.slice(REQUEST_ROUTE.length));
    const name = cleanName(params.get('nombre') ?? '').slice(0, MAX_NAME_LENGTH);
    const category = params.get('categoria');
    if (!name || !['mayor', 'menor'].includes(category)) return null;
    return { name, isAdult: category === 'mayor', since: parseDate(params.get('desde') ?? '') ?? '' };
};
