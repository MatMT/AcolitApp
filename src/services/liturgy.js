/**
 * liturgy.js
 * Color litúrgico de cada día según el calendario romano general. Se calcula para
 * cualquier año a partir de la Pascua, sin conexión. Epifanía, Ascensión y Corpus
 * Christi van en domingo, como en buena parte de América.
 */
import { addDays, fromDateKey } from './dates.js';

export const COLOR_LABELS = { green: 'Verde', purple: 'Morado', white: 'Blanco', red: 'Rojo', rose: 'Rosa' };

const SOLEMNITIES = {
    '01-01': ['white', 'Santa María, Madre de Dios'],
    '06-24': ['white', 'Natividad de San Juan Bautista'],
    '06-29': ['red', 'Santos Pedro y Pablo'],
    '08-15': ['white', 'Asunción de la Virgen María'],
    '11-01': ['white', 'Todos los Santos'],
    '11-02': ['purple', 'Fieles Difuntos'],
    '12-25': ['white', 'Natividad del Señor'],
    // Fiestas del Señor: también prevalecen sobre un domingo ordinario
    '02-02': ['white', 'Presentación del Señor'],
    '08-06': ['white', 'Transfiguración del Señor'],
    '09-14': ['red', 'Exaltación de la Santa Cruz'],
    '11-09': ['white', 'Dedicación de la Basílica de Letrán'],
};

const FEASTS = {
    '01-25': ['white', 'Conversión de San Pablo'],
    '02-22': ['white', 'Cátedra de San Pedro'],
    '04-25': ['red', 'San Marcos'],
    '05-03': ['red', 'Santos Felipe y Santiago'],
    '05-14': ['red', 'San Matías'],
    '05-31': ['white', 'Visitación de la Virgen María'],
    '07-03': ['red', 'Santo Tomás, apóstol'],
    '07-22': ['white', 'Santa María Magdalena'],
    '07-25': ['red', 'Santiago, apóstol'],
    '08-10': ['red', 'San Lorenzo'],
    '08-24': ['red', 'San Bartolomé'],
    '09-08': ['white', 'Natividad de la Virgen María'],
    '09-21': ['red', 'San Mateo'],
    '09-29': ['white', 'Santos Arcángeles'],
    '10-18': ['red', 'San Lucas'],
    '10-28': ['red', 'Santos Simón y Judas'],
    '11-30': ['red', 'San Andrés'],
    '12-12': ['white', 'Nuestra Señora de Guadalupe'], // fiesta en América
    '12-26': ['red', 'San Esteban'],
    '12-27': ['white', 'San Juan, evangelista'],
    '12-28': ['red', 'Santos Inocentes'],
};

const MEMORIALS = {
    '01-02': ['white', 'Santos Basilio y Gregorio'],
    '01-17': ['white', 'San Antonio, abad'],
    '01-21': ['red', 'Santa Inés'],
    '01-24': ['white', 'San Francisco de Sales'],
    '01-26': ['white', 'Santos Timoteo y Tito'],
    '01-28': ['white', 'Santo Tomás de Aquino'],
    '01-31': ['white', 'San Juan Bosco'],
    '02-05': ['red', 'Santa Águeda'],
    '02-06': ['red', 'Santos Pablo Miki y compañeros'],
    '02-10': ['white', 'Santa Escolástica'],
    '02-14': ['white', 'Santos Cirilo y Metodio'],
    '02-23': ['red', 'San Policarpo'],
    '04-07': ['white', 'San Juan Bautista de La Salle'],
    '04-11': ['red', 'San Estanislao'],
    '04-29': ['white', 'Santa Catalina de Siena'],
    '05-02': ['white', 'San Atanasio'],
    '05-26': ['white', 'San Felipe Neri'],
    '06-01': ['red', 'San Justino'],
    '06-03': ['red', 'Santos Carlos Luanga y compañeros'],
    '06-05': ['red', 'San Bonifacio'],
    '06-11': ['red', 'San Bernabé'],
    '06-13': ['white', 'San Antonio de Padua'],
    '06-21': ['white', 'San Luis Gonzaga'],
    '06-28': ['red', 'San Ireneo'],
    '07-11': ['white', 'San Benito'],
    '07-15': ['white', 'San Buenaventura'],
    '07-26': ['white', 'Santos Joaquín y Ana'],
    '07-29': ['white', 'Santos Marta, María y Lázaro'],
    '07-31': ['white', 'San Ignacio de Loyola'],
    '08-01': ['white', 'San Alfonso María de Ligorio'],
    '08-04': ['white', 'San Juan María Vianney'],
    '08-08': ['white', 'Santo Domingo'],
    '08-11': ['white', 'Santa Clara'],
    '08-14': ['red', 'San Maximiliano Kolbe'],
    '08-20': ['white', 'San Bernardo'],
    '08-21': ['white', 'San Pío X'],
    '08-22': ['white', 'Santa María Reina'],
    '08-27': ['white', 'Santa Mónica'],
    '08-28': ['white', 'San Agustín'],
    '08-29': ['red', 'Martirio de San Juan Bautista'],
    '09-03': ['white', 'San Gregorio Magno'],
    '09-13': ['white', 'San Juan Crisóstomo'],
    '09-15': ['white', 'Nuestra Señora de los Dolores'],
    '09-16': ['red', 'Santos Cornelio y Cipriano'],
    '09-20': ['red', 'Santos Andrés Kim y compañeros'],
    '09-23': ['white', 'San Pío de Pietrelcina'],
    '09-27': ['white', 'San Vicente de Paúl'],
    '09-30': ['white', 'San Jerónimo'],
    '10-01': ['white', 'Santa Teresa del Niño Jesús'],
    '10-02': ['white', 'Santos Ángeles Custodios'],
    '10-04': ['white', 'San Francisco de Asís'],
    '10-07': ['white', 'Nuestra Señora del Rosario'],
    '10-15': ['white', 'Santa Teresa de Jesús'],
    '10-17': ['red', 'San Ignacio de Antioquía'],
    '11-04': ['white', 'San Carlos Borromeo'],
    '11-10': ['white', 'San León Magno'],
    '11-11': ['white', 'San Martín de Tours'],
    '11-12': ['red', 'San Josafat'],
    '11-17': ['white', 'Santa Isabel de Hungría'],
    '11-21': ['white', 'Presentación de la Virgen María'],
    '11-22': ['red', 'Santa Cecilia'],
    '11-24': ['red', 'Santos Andrés Dung-Lac y compañeros'],
    '12-03': ['white', 'San Francisco Javier'],
    '12-07': ['white', 'San Ambrosio'],
    '12-13': ['red', 'Santa Lucía'],
    '12-14': ['white', 'San Juan de la Cruz'],
};

const ROMAN = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
];
const toRoman = (number) => {
    const [value, text] = ROMAN.find(([size]) => size <= number) ?? [];
    return value ? text + toRoman(number - value) : '';
};

const isSunday = (key) => fromDateKey(key).getDay() === 0;
/** Primer domingo a partir de una fecha, ella incluida */
const sundayFrom = (key) => addDays(key, (7 - fromDateKey(key).getDay()) % 7);
const weeksBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / (7 * 86400000));

/** Domingo de Pascua (algoritmo gregoriano de Meeus) */
export const getEaster = (year) => {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
    const n = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
    return `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
};

/** Fechas móviles del año y celebraciones que prevalecen sobre cualquier domingo */
const buildYear = (year) => {
    const easter = getEaster(year);
    const fromEaster = (days) => addDays(easter, days);
    const ashWednesday = fromEaster(-46);
    const palmSunday = fromEaster(-7);
    const pentecost = fromEaster(49);
    const advent = sundayFrom(`${year}-11-27`);
    const epiphany = sundayFrom(`${year}-01-02`);
    const lateEpiphany = epiphany >= `${year}-01-07`;
    const baptism = addDays(epiphany, lateEpiphany ? 1 : 7);

    // San José, la Anunciación y la Inmaculada se trasladan si chocan con días de mayor rango
    const joseph = `${year}-03-19`;
    const annunciation = `${year}-03-25`;
    const immaculate = `${year}-12-08`;
    const afterSunday = (key) => (isSunday(key) ? addDays(key, 1) : key);

    const major = {
        [epiphany]: ['white', 'Epifanía del Señor'],
        [baptism]: ['white', 'Bautismo del Señor'],
        [joseph >= palmSunday && joseph <= easter ? addDays(palmSunday, -1) : afterSunday(joseph)]: ['white', 'San José'],
        [annunciation >= palmSunday && annunciation <= fromEaster(7) ? fromEaster(8) : afterSunday(annunciation)]: [
            'white',
            'Anunciación del Señor',
        ],
        [afterSunday(immaculate)]: ['white', 'Inmaculada Concepción'],
        [ashWednesday]: ['purple', 'Miércoles de Ceniza'],
        [fromEaster(-21)]: ['rose', 'IV Domingo de Cuaresma, Laetare'],
        [palmSunday]: ['red', 'Domingo de Ramos'],
        [fromEaster(-3)]: ['white', 'Jueves Santo'],
        [fromEaster(-2)]: ['red', 'Viernes Santo'],
        [fromEaster(-1)]: ['white', 'Sábado Santo'],
        [easter]: ['white', 'Domingo de Pascua'],
        [fromEaster(42)]: ['white', 'Ascensión del Señor'],
        [pentecost]: ['red', 'Pentecostés'],
        [fromEaster(50)]: ['white', 'María, Madre de la Iglesia'],
        [fromEaster(56)]: ['white', 'Santísima Trinidad'],
        [fromEaster(63)]: ['white', 'Corpus Christi'],
        [fromEaster(68)]: ['white', 'Sagrado Corazón de Jesús'],
        [addDays(advent, -7)]: ['white', 'Cristo Rey'],
        [addDays(advent, 14)]: ['rose', 'III Domingo de Adviento, Gaudete'],
    };

    return {
        easter,
        ashWednesday,
        palmSunday,
        pentecost,
        advent,
        baptism,
        firstOrdinarySunday: lateEpiphany ? epiphany : baptism,
        christmas: `${year}-12-25`,
        holyFamily: isSunday(`${year}-12-25`) ? `${year}-12-30` : sundayFrom(`${year}-12-26`),
        immaculateHeart: fromEaster(69),
        major,
    };
};

const years = new Map();
const getYear = (year) => {
    if (!years.has(year)) years.set(year, buildYear(year));
    return years.get(year);
};

/** Tiempo litúrgico, su color y, si es domingo, cuál */
const getSeason = (key, year) => {
    const sunday = (number, season) => `${toRoman(number)} Domingo ${season}`;
    if (key >= year.christmas || key <= year.baptism) {
        return { color: 'white', name: 'Navidad', sunday: 'Domingo de Navidad' };
    }
    if (key >= year.advent) {
        return { color: 'purple', name: 'Adviento', sunday: sunday(weeksBetween(year.advent, key) + 1, 'de Adviento') };
    }
    if (key > year.pentecost) {
        return { color: 'green', name: 'Tiempo ordinario', sunday: sunday(35 - weeksBetween(key, year.advent), 'ordinario') };
    }
    if (key >= year.easter) {
        return { color: 'white', name: 'Pascua', sunday: sunday(weeksBetween(year.easter, key) + 1, 'de Pascua') };
    }
    if (key >= year.palmSunday) return { color: 'purple', name: 'Semana Santa' };
    if (key >= year.ashWednesday) {
        return { color: 'purple', name: 'Cuaresma', sunday: sunday(6 - weeksBetween(key, year.easter) + 1, 'de Cuaresma') };
    }
    return {
        color: 'green',
        name: 'Tiempo ordinario',
        sunday: sunday(weeksBetween(year.firstOrdinarySunday, key) + 1, 'ordinario'),
    };
};

/** Color y celebración de un día: { color, name } */
export const getLiturgicalDay = (key) => {
    const year = getYear(Number(key.slice(0, 4)));
    const day = key.slice(5);
    const season = getSeason(key, year);
    const result = ([color, name]) => ({ color, name });

    if (year.major[key]) return result(year.major[key]);
    const inEasterWeeks = key >= year.palmSunday && key <= addDays(year.easter, 7);
    if (inEasterWeeks) return { color: season.color, name: (isSunday(key) && season.sunday) || season.name };

    const strongSunday = isSunday(key) && season.color === 'purple';
    if (SOLEMNITIES[day] && !strongSunday) return result(SOLEMNITIES[day]);
    if (key === year.holyFamily) return { color: 'white', name: 'Sagrada Familia' };
    if (isSunday(key)) return { color: season.color, name: season.sunday };
    if (FEASTS[day]) return result(FEASTS[day]);

    // En Cuaresma y del 17 al 24 de diciembre las memorias no cambian el color
    const isPrivilegedWeekday = season.name === 'Cuaresma' || (day >= '12-17' && day <= '12-24');
    if (key === year.immaculateHeart) return { color: 'white', name: 'Inmaculado Corazón de María' };
    if (MEMORIALS[day] && !isPrivilegedWeekday) return result(MEMORIALS[day]);
    return { color: season.color, name: season.name };
};

/** Color y celebración de una misa, que puede no ser la del día: { color, name } */
export const getMassLiturgy = ({ date, type }) => {
    const day = getLiturgicalDay(date);
    if (type !== 'solemne') return day;
    // La misa de Nochebuena ya es de Navidad, aunque el día siga siendo de Adviento
    if (date.endsWith('-12-24')) return { color: 'white', name: 'Natividad del Señor' };
    // Una misa solemne en un día verde se celebra de blanco
    return day.color === 'green' ? { ...day, color: 'white' } : day;
};
