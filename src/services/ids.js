/** Identificador único. `randomUUID` no existe al abrir la app por http desde otro dispositivo. */
export const createId = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
