/**
 * useAcolyteStore.js
 * Store Zustand para la gestión del directorio de acólitos.
 * Los datos se leen y guardan a través de `repository`.
 */

import { create } from 'zustand';
import { repository } from '../data';
import { createId } from '../services/ids';
import { trySave } from './useStorageStore';

export const useAcolyteStore = create(
    (set, get) => ({
        // ─── State ───────────────────────────────────────────────────────────
        acolytes: [],

        /** Carga el directorio guardado */
        load: async () => {
            set({ acolytes: await repository.listAcolytes() });
        },

        // ─── Acciones ────────────────────────────────────────────────────────

        /** Agrega un acólito. Devuelve si se pudo guardar. */
        addAcolyte: async ({ name, isAdult }) => {
            const acolyte = { id: createId(), name: name.trim(), isAdult };
            const saved = await trySave(() => repository.addAcolytes([acolyte]));
            if (saved) set((state) => ({ acolytes: [...state.acolytes, acolyte] }));
            return saved;
        },

        /** Cambia el nombre o la categoría. Devuelve si se pudo guardar. */
        updateAcolyte: async ({ id, name, isAdult }) => {
            const acolyte = { id, name: name.trim(), isAdult };
            const saved = await trySave(() => repository.updateAcolyte(acolyte));
            if (saved) set((state) => ({ acolytes: state.acolytes.map((a) => (a.id === id ? acolyte : a)) }));
            return saved;
        },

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

        /** Importa acólitos desde contenido CSV */
        importFromCSV: async (csvContent) => {
            try {
                const lines = csvContent.split('\n').filter((l) => l.trim());
                if (lines.length === 0) throw new Error('El archivo CSV está vacío');

                const firstLine = lines[0].toLowerCase();
                const hasHeader =
                    firstLine.includes('nombre') ||
                    firstLine.includes('apellido') ||
                    firstLine.includes('clasificacion');
                const dataLines = hasHeader ? lines.slice(1) : lines;

                const imported = [];
                const errors = [];

                dataLines.forEach((line, index) => {
                    const lineNumber = hasHeader ? index + 2 : index + 1;
                    const parts = line.split(/[,;]/).map((p) => p.trim());

                    if (parts.length < 3) {
                        errors.push(`Línea ${lineNumber}: Formato incorrecto (se esperan 3 columnas)`);
                        return;
                    }

                    const [nombre, apellido, clasificacionRaw] = parts;
                    if (!nombre || !apellido) {
                        errors.push(`Línea ${lineNumber}: Nombre o apellido vacío`);
                        return;
                    }

                    const clasificacion = clasificacionRaw.trim().toLowerCase();
                    let isAdult;
                    // Usar comparación exacta para evitar que 'm' haga match con 'menor'
                    if (clasificacion === 'mayor' || clasificacion === 'adulto' || clasificacion === 'a') {
                        isAdult = true;
                    } else if (clasificacion === 'menor' || clasificacion === 'niño' || clasificacion === 'n' || clasificacion === 'm') {
                        isAdult = false;
                    } else {
                        errors.push(`Línea ${lineNumber}: Clasificación no reconocida "${clasificacionRaw}"`);
                        return;
                    }

                    imported.push({
                        name: `${nombre} ${apellido}`,
                        isAdult,
                        id: createId(),
                    });
                });

                if (imported.length > 0) {
                    if (!(await trySave(() => repository.addAcolytes(imported)))) {
                        return { success: false, imported: 0, errors: ['No se pudieron guardar los acólitos'] };
                    }
                    set((state) => ({ acolytes: [...state.acolytes, ...imported] }));
                    return { success: true, imported: imported.length, errors: errors.length > 0 ? errors : null };
                }

                return {
                    success: false,
                    imported: 0,
                    errors: errors.length > 0 ? errors : ['No se pudo importar ningún acólito'],
                };
            } catch (error) {
                return { success: false, imported: 0, errors: [error.message] };
            }
        },

        /** Lista de acólitos en CSV, con el mismo formato que acepta la importación */
        getCSV: () => {
            const rows = get().acolytes.map((a) => {
                const [nombre, ...apellidos] = a.name.trim().split(' ');
                return `${nombre},${apellidos.join(' ')},${a.isAdult ? 'Mayor' : 'Menor'}`;
            });
            return ['Nombre,Apellido,Clasificación', ...rows].join('\n');
        },
    })
);
