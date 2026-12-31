import { useSyncExternalStore } from 'react';

const subscribe = (callback) => {
    window.addEventListener('hashchange', callback);
    return () => window.removeEventListener('hashchange', callback);
};

/** La parte de la dirección que va después de `#`, que decide qué pantalla se abre */
export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);

/** Quita el `#…` para que una recarga no repita la misma solicitud */
export const clearHash = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
};

export const getBaseUrl = () => window.location.origin + window.location.pathname;
