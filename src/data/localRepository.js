/**
 * localRepository.js
 * Acceso a datos sobre localStorage.
 *
 * Todas las funciones son asíncronas aunque localStorage no lo necesite: así una
 * implementación contra una API puede ofrecer las mismas funciones sin tocar los stores.
 * Si una lectura o escritura falla, la promesa se rechaza.
 */

const KEYS = {
    acolytes: 'acolitapp:acolytes',
    schedules: 'acolitapp:schedules',
    settings: 'acolitapp:settings',
    participations: 'acolitapp:participations',
};

// Claves usadas antes de existir esta capa. Se leen una sola vez y no se borran.
const LEGACY_KEYS = { acolytes: 'acolytes', schedule: 'participationHistory' };

export const createLocalRepository = (storage) => {
    const read = (key) => {
        const raw = storage.getItem(key);
        return raw === null ? null : JSON.parse(raw);
    };
    const write = (key, value) => storage.setItem(key, JSON.stringify(value));

    /** Lee datos antiguos: array directo, o envueltos por Zustand en { state } */
    const readLegacyList = (key, field) => {
        const legacy = read(key);
        const list = Array.isArray(legacy) ? legacy : legacy?.state?.[field];
        return Array.isArray(list) ? list : [];
    };

    const readAcolytes = () => read(KEYS.acolytes) ?? readLegacyList(LEGACY_KEYS.acolytes, 'acolytes');
    const readSchedules = () => read(KEYS.schedules) ?? [];
    const readSettings = () => {
        const saved = read(KEYS.settings);
        if (saved) return saved;
        const { scheduleMonths, adultRatio, initialTeam } = read(LEGACY_KEYS.schedule)?.state ?? {};
        return { scheduleMonths, adultRatio, initialTeam };
    };

    return {
        // ─── Acólitos ────────────────────────────────────────────────────────
        listAcolytes: async () => readAcolytes(),

        /** Añade a los nuevos y actualiza a los que ya existen, según su ID */
        saveAcolytes: async (acolytes) => {
            const byId = new Map(readAcolytes().map((a) => [a.id, a]));
            acolytes.forEach((a) => byId.set(a.id, a));
            write(KEYS.acolytes, [...byId.values()]);
        },

        deleteAcolyte: async (id) => write(KEYS.acolytes, readAcolytes().filter((a) => a.id !== id)),

        clearAcolytes: async () => write(KEYS.acolytes, []),

        // ─── Calendarios confirmados ─────────────────────────────────────────
        listSchedules: async () => readSchedules(),

        saveSchedule: async (schedule) =>
            write(KEYS.schedules, [schedule, ...readSchedules().filter((s) => s.id !== schedule.id)]),

        deleteSchedule: async (id) => write(KEYS.schedules, readSchedules().filter((s) => s.id !== id)),

        // ─── Configuración ───────────────────────────────────────────────────
        getSettings: async () => readSettings(),

        /** Guarda solo los campos recibidos; el resto se conserva */
        saveSettings: async (changes) => write(KEYS.settings, { ...readSettings(), ...changes }),

        // ─── Contadores heredados ────────────────────────────────────────────
        /** Participaciones anteriores a los calendarios guardados. Solo lectura. */
        listInitialParticipations: async () =>
            read(KEYS.participations) ?? readLegacyList(LEGACY_KEYS.schedule, 'participationHistory'),
    };
};
