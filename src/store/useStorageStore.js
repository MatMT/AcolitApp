/**
 * useStorageStore.js
 * Estado de la carga inicial y de los errores al guardar.
 */

import { create } from 'zustand';

export const useStorageStore = create((set) => ({
    status: 'loading', // 'loading' | 'ready' | 'error'
    saveFailed: false,
    setStatus: (status) => set({ status }),
    dismissSaveError: () => set({ saveFailed: false }),
}));

/** Ejecuta una escritura y avisa en la interfaz si falla. Devuelve si se guardó. */
export const trySave = async (write) => {
    try {
        await write();
        useStorageStore.setState({ saveFailed: false });
        return true;
    } catch (error) {
        console.error('No se pudo guardar:', error);
        useStorageStore.setState({ saveFailed: true });
        return false;
    }
};
