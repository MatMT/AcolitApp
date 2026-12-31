import { useEffect, useState } from 'react';
import { toDateKey } from './services/dates';
import { getLiturgicalDay } from './services/liturgy';

/** Pinta la app con el color litúrgico de un día. Los tonos están en index.css. */
export const applyTheme = (dateKey) => {
    const root = document.documentElement;
    root.dataset.liturgy = getLiturgicalDay(dateKey).color;
    const color = getComputedStyle(root).getPropertyValue('--brand-700').trim();
    if (color) document.querySelector('meta[name="theme-color"]').content = `rgb(${color.replaceAll(' ', ', ')})`;
};

/** Fecha de hoy. Se actualiza al volver a la app, por si quedó abierta de un día para otro. */
export const useToday = () => {
    const [today, setToday] = useState(() => toDateKey(new Date()));
    useEffect(() => {
        const update = () => setToday(toDateKey(new Date()));
        document.addEventListener('visibilitychange', update);
        return () => document.removeEventListener('visibilitychange', update);
    }, []);
    return today;
};
