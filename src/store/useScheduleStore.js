/**
 * useScheduleStore.js
 * Store Zustand para la configuración, el borrador y los calendarios confirmados.
 */

import { create } from 'zustand';
import { repository } from '../data';
import { useAcolyteStore } from './useAcolyteStore';
import { trySave } from './useStorageStore';
import {
    addCommitments,
    calculateExpectedParticipations,
    generateDays,
    pickTeam,
    rankForDate,
} from '../services/scheduleEngine';
import { calculateHistory, getNextPeriod } from '../services/participationHistory';
import {
    createRedo,
    createSchedule,
    getUpcomingSundays,
    insertDay,
    normalizeSchedule,
    removeDay,
    replaceMember,
} from '../services/scheduleModel';
import { addDays, toDateKey } from '../services/dates';

const DEFAULT_SETTINGS = {
    scheduleMonths: 3,
    adults: 2,          // mayores por misa
    minors: 2,          // menores por misa
    fillShortage: true, // cubrir con la otra categoría si falta gente
    initialTeam: [],    // IDs fijados para el primer domingo
    countSince: null,   // último reinicio de participaciones
    exportFormat: 'list', // 'list' o 'calendar'
};

/** Antes solo se guardaba `adultRatio`, sobre equipos siempre de 4 */
const readSettings = ({ adultRatio, ...saved }) => {
    const migrated = Number.isInteger(adultRatio) ? { adults: adultRatio, minors: 4 - adultRatio } : {};
    const candidates = { ...migrated, ...saved };
    return Object.fromEntries(
        Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [key, candidates[key] ?? fallback])
    );
};

/** Quienes entran en el reparto. Los inactivos no figuran en los calendarios nuevos. */
const getAcolytes = () => useAcolyteStore.getState().acolytes.filter((a) => a.active);

/** Un borrador que rehace un calendario deja de valer si ese calendario cambia */
const dropRedo = (draft, scheduleId) => (draft?.replaces === scheduleId ? null : draft);

export const useScheduleStore = create((set, get) => ({
    // ─── State ───────────────────────────────────────────────────────────────
    ...DEFAULT_SETTINGS,
    initialParticipations: [], // contadores heredados de versiones antiguas
    draft: null,               // calendario generado sin confirmar, o que rehace uno confirmado
    schedules: [],             // calendarios confirmados

    /** Carga la configuración y los calendarios guardados */
    load: async () => {
        const [settings, initialParticipations, schedules] = await Promise.all([
            repository.getSettings(),
            repository.listInitialParticipations(),
            repository.listSchedules(),
        ]);
        set({ ...readSettings(settings), initialParticipations, schedules: schedules.map(normalizeSchedule) });
    },

    updateSettings: (changes) => {
        set(changes);
        return trySave(() => repository.saveSettings(changes));
    },

    // ─── Historial ───────────────────────────────────────────────────────────

    /** Participaciones y carga de cada acólito según los calendarios confirmados */
    getHistory: (acolytes, schedules = get().schedules) => {
        const { initialParticipations, countSince } = get();
        return calculateHistory({ acolytes, schedules, initialParticipations, countSince });
    },

    /** Empieza a contar de cero: los calendarios ya confirmados se conservan, pero dejan de sumar */
    resetParticipations: () => get().updateSettings({ countSince: new Date().toISOString() }),

    getExpectedParticipations: () => {
        const acolytes = getAcolytes();
        const { schedules, scheduleMonths, adults, minors } = get();
        const { startDate } = getNextPeriod(schedules);
        return calculateExpectedParticipations({ acolytes, startDate, months: scheduleMonths, adults, minors });
    },

    // ─── Borrador ────────────────────────────────────────────────────────────

    /** Genera un borrador con los ajustes actuales y conserva las misas especiales que tuviera el anterior */
    generateDraft: () => {
        const { draft, schedules, scheduleMonths, adults, minors, initialTeam, fillShortage, getHistory } = get();
        const replaced = schedules.find((s) => s.id === draft?.replaces);
        if (replaced) return get().redoSchedule(replaced, draft);

        const acolytes = getAcolytes();
        const days = generateDays({
            people: getHistory(acolytes),
            startDate: getNextPeriod(schedules).startDate,
            months: scheduleMonths,
            adults,
            minors,
            initialTeam,
            fillShortage,
            specials: draft?.days.filter((day) => day.added || day.replaced) ?? [],
        });
        set({ draft: createSchedule({ acolytes, days }) });
    },

    /**
     * Prepara un borrador que rehace, con los ajustes actuales, lo que falta de un calendario confirmado.
     * @param {Object} source - De dónde salen las misas especiales: el propio calendario o el borrador anterior
     */
    redoSchedule: (schedule, source = schedule) => {
        const { schedules, adults, minors, fillShortage, getHistory } = get();
        const acolytes = getAcolytes();
        const today = toDateKey(new Date());
        const days = generateDays({
            people: addCommitments(
                getHistory(acolytes, schedules.filter((s) => s.id !== schedule.id)),
                schedule.days.filter((day) => day.date <= today)
            ),
            startDate: addDays(today, 1),
            endDate: getUpcomingSundays(schedule, today).at(-1).date,
            adults,
            minors,
            fillShortage,
            specials: source.days.filter((day) => day.date > today && (day.added || day.replaced)),
        });
        set({ draft: normalizeSchedule(createRedo({ schedule, days, acolytes, today })) });
    },

    discardDraft: () => set({ draft: null }),

    /** Guarda el borrador como calendario definitivo. Devuelve si se pudo guardar. */
    confirmDraft: async () => {
        const { replaces, ...draft } = get().draft;
        const schedule = replaces
            ? { ...draft, id: replaces }
            : { ...draft, createdAt: new Date().toISOString() };
        if (!(await trySave(() => repository.saveSchedule(schedule)))) return false;
        set((state) => ({
            schedules: [...state.schedules.filter((s) => s.id !== schedule.id), schedule],
            draft: null,
        }));
        if (replaces) return true;
        // La asignación manual era para el primer domingo de este calendario
        await get().updateSettings({ initialTeam: [] });
        return true;
    },

    // ─── Calendarios confirmados ─────────────────────────────────────────────

    /** Guarda los cambios de un calendario, sea el borrador o uno confirmado */
    updateSchedule: async (schedule) => {
        if (get().draft?.id === schedule.id) {
            set({ draft: schedule });
            return true;
        }
        const saved = await trySave(() => repository.saveSchedule(schedule));
        if (saved) {
            set((state) => ({
                schedules: state.schedules.map((s) => (s.id === schedule.id ? schedule : s)),
                draft: dropRedo(state.draft, schedule.id),
            }));
        }
        return saved;
    },

    deleteSchedule: async (id) => {
        if (!(await trySave(() => repository.deleteSchedule(id)))) return;
        set((state) => ({
            schedules: state.schedules.filter((s) => s.id !== id),
            draft: dropRedo(state.draft, id),
        }));
    },

    /** Situación de cada acólito como si una misa del calendario no existiera */
    getPeopleWithoutDay: (schedule, dayId) => {
        const { draft, schedules, getHistory } = get();
        const acolytes = getAcolytes();
        const without = { ...schedule, days: schedule.days.filter((day) => day.id !== dayId) };
        return draft?.id === schedule.id
            ? addCommitments(getHistory(acolytes, schedules.filter((s) => s.id !== draft.replaces)), without.days)
            : getHistory(acolytes, schedules.map((s) => (s.id === schedule.id ? without : s)));
    },

    /**
     * Añade una misa especial y le busca equipo, sin tocar el resto del calendario.
     * @param {Object} schedule - Calendario en el que va (borrador o confirmado)
     * @param {Object} mass - { date, time, type, title, everyone, adults, minors }
     * @param {string} replacedId - Domingo que se convierte en esta misa (opcional)
     */
    addMass: ({ schedule, mass, replacedId }) => {
        const { fillShortage, getPeopleWithoutDay, updateSchedule } = get();
        const acolytes = getAcolytes();
        const acolyteIds = mass.everyone
            ? acolytes.map((a) => a.id)
            : pickTeam({
                  people: getPeopleWithoutDay(schedule, replacedId),
                  date: mass.date,
                  adults: mass.adults,
                  minors: mass.minors,
                  // Al convertir un domingo se respeta a quienes ya estaban avisados
                  fixedIds: schedule.days.find((day) => day.id === replacedId)?.acolyteIds,
                  fillShortage,
              });
        return updateSchedule(insertDay({ schedule, day: { ...mass, acolyteIds }, acolytes, replacedId }));
    },

    removeMass: (schedule, dayId) => get().updateSchedule(removeDay(schedule, dayId)),

    /** Quiénes pueden entrar en una misa, de más a menos indicado según el reparto */
    getCandidates: (schedule, mass) => {
        const people = get()
            .getPeopleWithoutDay(schedule, mass.id)
            .filter((person) => !mass.acolyteIds.includes(person.id))
            .sort((a, b) => a.name.localeCompare(b.name, 'es'));
        return rankForDate(people, mass.date);
    },

    /** Cambia a `outId` por `person` en una misa. Devuelve si se pudo guardar. */
    changeMember: ({ schedule, dayId, outId, person }) =>
        get().updateSchedule(replaceMember({ schedule, dayId, outId, person })),

    /** Lleva una corrección de nombre a los calendarios en que aparece la persona */
    renameParticipant: async (id, name) => {
        const { draft, schedules, updateSchedule } = get();
        const affected = [draft, ...schedules].filter((s) =>
            s?.participants.some((p) => p.id === id && p.name !== name)
        );
        for (const schedule of affected) {
            const participants = schedule.participants.map((p) => (p.id === id ? { ...p, name } : p));
            await updateSchedule({ ...schedule, participants });
        }
    },
}));

// Si alguien del borrador se elimina, pasa a inactivo o cambia de categoría, hay que volver a generarlo
useAcolyteStore.subscribe(({ acolytes }) => {
    const { draft } = useScheduleStore.getState();
    if (!draft) return;
    const byId = new Map(acolytes.filter((a) => a.active).map((a) => [a.id, a]));
    const today = toDateKey(new Date());
    const assigned = new Set(draft.days.filter((day) => day.date >= today).flatMap((day) => day.acolyteIds));
    // Lo ya pasado, en un borrador que rehace un calendario, no depende del directorio actual
    if (draft.participants.some((p) => (assigned.has(p.id) || !draft.replaces) && byId.get(p.id)?.isAdult !== p.isAdult)) {
        useScheduleStore.setState({ draft: null });
    }
});
