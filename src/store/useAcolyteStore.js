/**
 * useAcolyteStore.js
 * Store Zustand para la gestión del directorio de acólitos.
 * Los datos se leen y guardan a través de `repository`.
 */

import { create } from 'zustand';
import { repository } from '../data';
import { changeAcolyte, createAcolyte, formatList, normalizeAcolyte, parseList } from '../services/acolyteModel';
import { trySave } from './useStorageStore';

export const useAcolyteStore = create((set, get) => {
    /** Añade o actualiza según el ID. Devuelve si se pudo guardar. */
    const save = async (changed) => {
        const saved = await trySave(() => repository.saveAcolytes(changed));
        if (saved) {
            const byId = new Map(get().acolytes.map((a) => [a.id, a]));
            changed.forEach((a) => byId.set(a.id, a));
            set({ acolytes: [...byId.values()] });
        }
        return saved;
    };

    return {
        acolytes: [],

        /** Carga el directorio guardado */
        load: async () => {
            set({ acolytes: (await repository.listAcolytes()).map(normalizeAcolyte) });
        },

        addAcolyte: (data) => save([createAcolyte(data)]),

        /** Cambia solo los datos recibidos: { id, name, isAdult, active, since } */
        updateAcolyte: ({ id, ...changes }) =>
            save([changeAcolyte(get().acolytes.find((a) => a.id === id), changes)]),

        /** Elimina un acólito por ID. Devuelve si se pudo guardar. */
        deleteAcolyte: async (id) => {
            const saved = await trySave(() => repository.deleteAcolyte(id));
            if (saved) set((state) => ({ acolytes: state.acolytes.filter((a) => a.id !== id) }));
            return saved;
        },

        /** Elimina todos los acólitos. Devuelve si se pudo guardar el cambio. */
        clearAcolytes: async () => {
            const saved = await trySave(() => repository.clearAcolytes());
            if (saved) set({ acolytes: [] });
            return saved;
        },

        /** Importa una lista en CSV o pegada. Devuelve { added, updated, errors } con los totales. */
        importList: async (text) => {
            const { added, updated, errors } = parseList(text, get().acolytes);
            const changed = [...added, ...updated];
            if (changed.length > 0 && !(await save(changed))) {
                return { added: 0, updated: 0, errors: ['No se pudo guardar la lista'] };
            }
            return { added: added.length, updated: updated.length, errors };
        },

        getCSV: () => formatList(get().acolytes),
    };
});
