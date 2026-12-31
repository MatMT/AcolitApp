/**
 * verify-algorithm.mjs
 * Script de verificación del algoritmo de asignaciones.
 * Corre con: node src/services/verify-algorithm.mjs
 *
 * Prueba los siguientes invariantes:
 *   1. Equidad — las participaciones están balanceadas al final
 *   2. Sin repetición consecutiva — nadie sirve dos domingos seguidos
 *   3. Asignación manual — el primer domingo respeta el equipo definido
 *   4. Variedad — dos generaciones producen equipos distintos
 *   5. Clasificación — adultos y menores se asignan en la proporción correcta
 *   6. Continuidad — los calendarios confirmados cuentan en el siguiente
 *   7. Cambios — otra proporción, falta de gente o personas nuevas no rompen el reparto
 *   8. Misas especiales — se añaden, convierten y quitan sin alterar el resto
 */

import { addCommitments, generateDays, pickTeam, rankForDate } from './scheduleEngine.js';
import { calculateHistory, getNextPeriod } from './participationHistory.js';
import { createExportScope, createRedo, createSchedule, getUpcomingSundays, getAllMasses, insertDay, normalizeSchedule, removeDay, replaceMember } from './scheduleModel.js';
import { changeAcolyte, createAcolyte, formatList, getRequestLink, normalizeAcolyte, parseList, parseRequest } from './acolyteModel.js';
import { createCalendarLayout, PAGE_WIDTH } from './calendarLayout.js';
import { getPersonColors, PALETTE } from './personColors.js';
import { addDays, daysBetween, formatWeekday } from './dates.js';
import { getEaster, getLiturgicalDay, getMassLiturgy } from './liturgy.js';

// ─── Dataset de prueba (8 adultos, 8 menores) ────────────────────────────────

const ADULTS = [
    { id: 'a1', name: 'Edwin Gabriel', isAdult: true },
    { id: 'a2', name: 'Anderson Aarón', isAdult: true },
    { id: 'a3', name: 'Eleazar Omar', isAdult: true },
    { id: 'a4', name: 'Fatima Saraí', isAdult: true },
    { id: 'a5', name: 'Kevin Ezequiel', isAdult: true },
    { id: 'a6', name: 'Dayana Nicolle', isAdult: true },
    { id: 'a7', name: 'Stefani Guadalupe', isAdult: true },
    { id: 'a8', name: 'Arianna Marcela', isAdult: true },
];
const MINORS = [
    { id: 'm1', name: 'Fatima Guadalupe', isAdult: false },
    { id: 'm2', name: 'Milena Sofía', isAdult: false },
    { id: 'm3', name: 'Valeria & Iris', isAdult: false },
    { id: 'm4', name: 'Guillermo Alessandro', isAdult: false },
    { id: 'm5', name: 'Howard Steven', isAdult: false },
    { id: 'm6', name: 'Ashley Ninette', isAdult: false },
    { id: 'm7', name: 'Matías Emmanuel', isAdult: false },
    { id: 'm8', name: 'Kimberly Stace', isAdult: false },
];
const ALL = [...ADULTS, ...MINORS];

// ─── Suite de tests ──────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  OK     ${name}`);
        passed++;
    } catch (err) {
        console.log(`  FALLO  ${name}`);
        console.log(`     → ${err.message}`);
        failed++;
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

const START = '2027-01-01';
const history = (schedules, { acolytes = ALL, ...extra } = {}) =>
    calculateHistory({ acolytes, schedules, initialParticipations: [], countSince: null, ...extra });
const generate = (options = {}, schedules = [], acolytes = ALL) =>
    generateDays({
        people: history(schedules, { acolytes }),
        startDate: getNextPeriod(schedules, START).startDate,
        months: 3,
        adults: 2,
        minors: 2,
        ...options,
    });
/** Confirma un calendario más a continuación de los anteriores */
const confirmNext = (schedules, { acolytes = ALL, createdAt = '2027-01-01T00:00:00Z', ...options } = {}) => [
    ...schedules,
    { ...createSchedule({ acolytes, days: generate(options, schedules, acolytes) }), createdAt },
];
const isAdult = (id) => id.startsWith('a');
const countAdults = (day) => day.acolyteIds.filter(isAdult).length;
const spread = (values) => Math.max(...values) - Math.min(...values);
const turnsOf = (days, id) => days.filter((day) => day.acolyteIds.includes(id)).length;
const assertNoConsecutive = (days) =>
    days.slice(1).forEach((day, i) => {
        const repeated = day.acolyteIds.filter((id) => days[i].acolyteIds.includes(id));
        assert(repeated.length === 0, `${day.date}: repiten ${repeated.join(', ')}`);
    });

console.log('\n1. Un calendario\n');
{
    const days = generate();
    test('Solo domingos, sin huecos', () => {
        assert(days.length === 13, `${days.length} domingos`);
        days.forEach((day) => assert(formatWeekday(day.date) === 'Domingo', `${day.date} no es domingo`));
        days.slice(1).forEach((day, i) => assert(daysBetween(day.date, days[i].date) === 7, `Hueco en ${day.date}`));
    });
    test('Cada misa tiene 2 mayores y 2 menores distintos', () =>
        days.forEach((day) => assert(new Set(day.acolyteIds).size === 4 && countAdults(day) === 2, day.date)));
    test('Nadie sirve dos domingos seguidos', () => assertNoConsecutive(days));
    test('La diferencia de turnos es de 2 como mucho y participan todos', () =>
        [ADULTS, MINORS].forEach((group) => {
            const turns = group.map((a) => turnsOf(days, a.id));
            assert(spread(turns) <= 2 && Math.min(...turns) > 0, turns.join(', '));
        }));
    test('Dos generaciones dan equipos distintos', () => {
        const prints = new Set(Array.from({ length: 10 }, () => JSON.stringify(generate().slice(0, 3))));
        assert(prints.size >= 3, `Solo ${prints.size} combinaciones`);
    });
}

console.log('\n2. Asignación manual del primer domingo\n');
{
    test('Respeta a los elegidos y completa el resto', () => {
        const [first] = generate({ initialTeam: ['a1', 'm1'] });
        assert(first.acolyteIds.includes('a1') && first.acolyteIds.includes('m1'), 'Falta un elegido');
        assert(first.acolyteIds.length === 4 && countAdults(first) === 2, 'Equipo incompleto');
    });
    test('Si se bajan los puestos de mayores, un mayor no ocupa el de un menor', () => {
        const [first] = generate({ adults: 1, minors: 3, initialTeam: ['a1', 'a2', 'm1', 'm2'] });
        assert(countAdults(first) === 1 && first.acolyteIds.length === 4, first.acolyteIds.join(', '));
    });
}

console.log('\n3. Cambios en la proporción o en el directorio\n');
{
    test('Funciona con cualquier combinación de puestos', () =>
        [[1, 3], [3, 1], [0, 4], [4, 0], [1, 1], [3, 3]].forEach(([adults, minors]) =>
            generate({ adults, minors }).forEach((day) =>
                assert(countAdults(day) === adults && day.acolyteIds.length === adults + minors, `${adults}+${minors}`))));
    test('Cambiar la proporción entre calendarios mantiene el equilibrio', () => {
        let schedules = confirmNext([]);
        schedules = confirmNext(schedules, { adults: 1, minors: 3 });
        schedules = confirmNext(schedules, { adults: 3, minors: 1 });
        [ADULTS, MINORS].forEach((group) => {
            const turns = history(schedules).filter((p) => group.some((g) => g.id === p.id)).map((p) => p.participations);
            assert(spread(turns) <= 2, turns.join(', '));
        });
    });
    const fewMinors = [...ADULTS, MINORS[0]];
    test('Si faltan menores, cubren mayores', () =>
        generate({}, [], fewMinors).forEach((day) => assert(day.acolyteIds.length === 4 && countAdults(day) === 3, day.date)));
    test('Sin cobertura, el puesto queda libre', () =>
        generate({ fillShortage: false }, [], fewMinors).forEach((day) => assert(day.acolyteIds.length === 3, day.date)));
    test('Con menos gente que puestos, sirven todos sin repetirse', () =>
        generate({}, [], [ADULTS[0], MINORS[0]]).forEach((day) => assert(day.acolyteIds.length === 2, day.date)));

    const average = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
    /** Media de 60 repeticiones: turnos de `id` y de los demás mayores en el calendario siguiente */
    const compare = (before, after, id) => {
        const own = [];
        const others = [];
        for (let i = 0; i < 60; i++) {
            const last = confirmNext(confirmNext(confirmNext([], { acolytes: before }), { acolytes: before }), { acolytes: after }).at(-1);
            own.push(turnsOf(last.days, id));
            others.push(average(ADULTS.filter((a) => a.id !== id).map((a) => turnsOf(last.days, a.id))));
        }
        return average(own) - average(others);
    };
    test('Quien se incorpora no sirve más que los demás', () => {
        const diff = compare(ALL, [...ALL, { id: 'a9', name: 'Nueva', isAdult: true }], 'a9');
        assert(Math.abs(diff) < 0.6, `Diferencia media de ${diff.toFixed(2)} turnos`);
    });
    test('Quien pasa de menor a mayor tampoco', () => {
        const before = [...ALL, { id: 'a9', name: 'Crece', isAdult: false }];
        const diff = compare(before, [...ALL, { id: 'a9', name: 'Crece', isAdult: true }], 'a9');
        assert(Math.abs(diff) < 0.6, `Diferencia media de ${diff.toFixed(2)} turnos`);
    });
}

console.log('\n4. Calendarios seguidos\n');
{
    let schedules = [];
    for (let i = 0; i < 4; i++) schedules = confirmNext(schedules);
    const masses = getAllMasses(schedules);
    const total = (list, extra) => history(list, extra).reduce((sum, p) => sum + p.participations, 0);

    test('Continúan sin huecos, fechas repetidas ni acólitos seguidos', () => {
        masses.slice(1).forEach((mass, i) => assert(daysBetween(mass.date, masses[i].date) === 7, mass.date));
        assertNoConsecutive(masses);
    });
    test('Tras cuatro, la diferencia sigue siendo de 2 como mucho', () =>
        [true, false].forEach((adult) => {
            const turns = history(schedules).filter((p) => p.isAdult === adult).map((p) => p.participations);
            assert(spread(turns) <= 2, turns.join(', '));
        }));
    test('El historial suma todos los turnos y descuenta un calendario eliminado', () => {
        assert(total(schedules) === masses.length * 4, 'No suma');
        assert(total(schedules.slice(1)) === (masses.length - schedules[0].days.length) * 4, 'No descuenta');
    });
    test('Un reinicio ignora lo anterior y cuenta lo posterior', () => {
        const extra = { countSince: '2027-01-02T00:00:00Z', initialParticipations: [{ id: 'a1', participations: 5 }] };
        assert(total(schedules, extra) === 0, 'Cuenta lo anterior');
        const later = confirmNext(schedules, { createdAt: '2027-01-03T00:00:00Z' });
        assert(total(later, extra) === later.at(-1).days.length * 4, 'No cuenta lo posterior');
    });
    test('Los contadores heredados se suman, salvo valores corruptos', () => {
        const initialParticipations = [{ id: 'a1', participations: 5, isAdult: true }, { id: 'a2', participations: -3, isAdult: true }];
        const [a1, a2] = history([], { initialParticipations });
        assert(a1.participations === 5 && a2.participations === 0, 'Contadores incorrectos');
    });
    test('Si el último calendario ya pasó, el siguiente empieza hoy', () =>
        assert(getNextPeriod(schedules, '2029-06-06').startDate === '2029-06-06', 'Inicio incorrecto'));
    test('Lee los calendarios guardados con el formato anterior', () => {
        const old = { id: 'x', createdAt: '2027', adultRatio: 1, participants: ALL, days: [{ date: '2027-01-03', acolyteIds: ['a1', 'm1', 'm2', 'm3'] }] };
        const [mass] = getAllMasses([normalizeSchedule(old)]);
        assert(mass.adults === 1 && mass.minors === 3 && mass.missingAdults + mass.missingMinors === 0 && mass.team.length === 4, 'Mal leído');
    });
}

console.log('\n5. Misas especiales\n');
{
    const [base] = confirmNext([]);
    const wednesday = addDays(base.days[3].date, 3);
    const midweek = { date: wednesday, type: 'solemne', everyone: false, adults: 2, minors: 1 };
    const addMidweek = () => {
        const acolyteIds = pickTeam({ people: history([base]), ...midweek });
        return insertDay({ schedule: base, day: { ...midweek, acolyteIds }, acolytes: ALL });
    };

    test('Una misa entre semana evita a quienes sirven el domingo anterior y el siguiente', () => {
        const added = addMidweek().days.find((day) => day.added);
        const nearby = [...base.days[3].acolyteIds, ...base.days[4].acolyteIds];
        assert(added.acolyteIds.length === 3 && !added.acolyteIds.some((id) => nearby.includes(id)), added.acolyteIds.join(', '));
    });
    test('Añadirla no cambia ningún domingo y quitarla deja todo igual', () => {
        const schedule = addMidweek();
        const added = schedule.days.find((day) => day.added);
        assert(JSON.stringify(removeDay(schedule, added.id).days) === JSON.stringify(base.days), 'Hay cambios');
    });
    test('Una misa añadida en otra fecha no mueve el inicio del siguiente calendario', () => {
        const far = insertDay({ schedule: base, day: { ...midweek, date: '2027-12-24', acolyteIds: [] }, acolytes: ALL });
        assert(getNextPeriod([far], START).startDate === getNextPeriod([base], START).startDate, 'Se movió');
    });
    test('Si sirven todos, cuenta como turno pero no altera el reparto', () => {
        const everyone = { date: wednesday, type: 'solemne', everyone: true, adults: 0, minors: 0, acolyteIds: ALL.map((a) => a.id) };
        const before = history([base]);
        const after = history([insertDay({ schedule: base, day: everyone, acolytes: ALL })]);
        after.forEach((p, i) => {
            assert(p.participations === before[i].participations + 1, 'No cuenta el turno');
            assert(p.load === before[i].load && p.served.length === before[i].served.length, 'Altera el reparto');
        });
    });
    test('Convertir un domingo conserva a los avisados y se puede deshacer', () => {
        const sunday = base.days[2];
        const without = { ...base, days: base.days.filter((day) => day.id !== sunday.id) };
        const acolyteIds = pickTeam({ people: history([without]), date: sunday.date, adults: 3, minors: 3, fixedIds: sunday.acolyteIds });
        assert(acolyteIds.length === 6 && sunday.acolyteIds.every((id) => acolyteIds.includes(id)), 'Cambió a los avisados');
        const day = { date: sunday.date, type: 'solemne', adults: 3, minors: 3, acolyteIds };
        const converted = insertDay({ schedule: base, day, acolytes: ALL, replacedId: sunday.id });
        assert(converted.days.length === base.days.length, 'Duplicó el domingo');
        const again = insertDay({ schedule: converted, day: { ...day, title: 'Otra' }, acolytes: ALL, replacedId: sunday.id });
        const restored = removeDay(again, sunday.id).days.find((d) => d.id === sunday.id);
        assert(JSON.stringify(restored.acolyteIds) === JSON.stringify(sunday.acolyteIds) && restored.type === 'ordinaria', 'No se restauró');
    });
    test('Volver a generar conserva las misas especiales y descansa a su equipo', () => {
        const converted = { ...base.days[5], type: 'solemne', everyone: true, replaced: base.days[5] };
        const specials = [addMidweek().days.find((day) => day.added), converted];
        const days = generate({ specials });
        assert(days.length === base.days.length + 1, 'Número de misas incorrecto');
        assert(days.find((day) => day.date === converted.date).acolyteIds.length === ALL.length, 'No sirven todos');
        const added = days.find((day) => day.added);
        const near = days.filter((day) => day !== added && daysBetween(day.date, added.date) < 7);
        near.forEach((day) => assert(!day.acolyteIds.some((id) => added.acolyteIds.includes(id)), `Repite el ${day.date}`));
    });
    test('Una persona nueva puede entrar en una misa de un calendario ya hecho', () => {
        const acolytes = [...ALL, { id: 'a9', name: 'Nueva', isAdult: true }];
        const day = { ...midweek, acolyteIds: ['a9'] };
        const schedule = insertDay({ schedule: base, day, acolytes });
        assert(getAllMasses([schedule]).every((mass) => mass.team.every(Boolean)), 'Falta en participantes');
        const people = history([schedule], { acolytes });
        assert(people.at(-1).participations === 1 && people.at(-1).load > 2, 'Carga incorrecta');
        assert(addCommitments(people, []).length === acolytes.length, 'Pierde gente');
    });
}

console.log('\n6. Cambiar a una persona\n');
{
    const [base] = confirmNext([]);
    const day = base.days[4];
    const [outId] = day.acolyteIds;
    const getDay = (schedule) => schedule.days.find((d) => d.id === day.id);
    const turns = (schedule, id, acolytes = ALL) => history([schedule], { acolytes }).find((p) => p.id === id).participations;
    const without = { ...base, days: base.days.filter((d) => d.id !== day.id) };
    const candidates = rankForDate(history([without]), day.date).filter((p) => !day.acolyteIds.includes(p.id));

    test('Los primeros candidatos no sirven el domingo anterior ni el siguiente', () => {
        const nearby = [...base.days[3].acolyteIds, ...base.days[5].acolyteIds];
        assert(!nearby.includes(candidates[0].id), candidates[0].id);
        assert(nearby.includes(candidates.at(-1).id), 'Quien sirve cerca no está al final');
    });
    test('El cambio mueve el turno de una persona a otra y no toca otras misas', () => {
        const person = candidates.find((p) => p.isAdult);
        const changed = replaceMember({ schedule: base, dayId: day.id, outId, person });
        assert(getDay(changed).acolyteIds[0] === person.id && getDay(changed).acolyteIds.length === 4, 'Equipo incorrecto');
        assert(turns(changed, outId) === turns(base, outId) - 1, 'No descuenta');
        assert(turns(changed, person.id) === turns(base, person.id) + 1, 'No suma');
        const others = (schedule) => JSON.stringify(schedule.days.filter((d) => d.id !== day.id));
        assert(others(changed) === others(base), 'Cambia otras misas');
    });
    test('El puesto se puede dejar libre y ocupar después con alguien nuevo', () => {
        const vacant = replaceMember({ schedule: base, dayId: day.id, outId, person: null });
        const find = (schedule) => getAllMasses([schedule]).find((mass) => mass.id === day.id);
        assert(find(vacant).missingAdults === 1 && find(vacant).missingMinors === 0, 'No queda libre');
        const newcomer = { id: 'a9', name: 'Nueva', isAdult: true };
        const filled = replaceMember({ schedule: vacant, dayId: day.id, person: newcomer });
        assert(find(filled).missingAdults === 0 && find(filled).team.every(Boolean), 'No se ocupa');
        assert(turns(filled, 'a9', [...ALL, newcomer]) === 1, 'No cuenta el turno');
    });
}

{
    test('Rehacer un calendario cambia los puestos de lo que falta y conserva lo pasado', () => {
        const [base] = confirmNext([], { adults: 2, minors: 2 });
        const today = base.days[3].date;
        const past = base.days.filter((d) => d.date <= today);
        const upcoming = getUpcomingSundays(base, today);
        const days = generateDays({
            people: addCommitments(history([]), past),
            startDate: addDays(today, 1),
            endDate: upcoming.at(-1).date,
            adults: 3,
            minors: 1,
        });
        const redo = createRedo({ schedule: base, days, acolytes: ALL, today });
        assert(redo.replaces === base.id && redo.days.length === base.days.length, 'Faltan o sobran misas');
        assert(JSON.stringify(redo.days.slice(0, past.length)) === JSON.stringify(past), 'Cambia lo pasado');
        assert(redo.days.slice(past.length).every((d) => countAdults(d) === 3 && d.acolyteIds.length === 4), 'No usa los nuevos puestos');
        assertNoConsecutive(redo.days);
    });
}

console.log('\n7. Color litúrgico\n');
{
    // Fechas de los calendarios publicados para 2026-2030
    const check = (expected) =>
        Object.entries(expected).forEach(([key, color]) => {
            const day = getLiturgicalDay(key);
            assert(day.color === color, `${key} (${day.name}): ${day.color}, se esperaba ${color}`);
        });

    test('La Pascua cae en la fecha publicada', () => {
        const dates = ['2026-04-05', '2027-03-28', '2028-04-16', '2029-04-01', '2030-04-21', '2038-04-25'];
        dates.forEach((date) => assert(getEaster(Number(date.slice(0, 4))) === date, date));
    });
    test('Cada tiempo y domingo especial tiene su color', () => {
        check({
            '2027-01-10': 'white', '2027-01-17': 'green', '2027-02-10': 'purple', '2027-03-07': 'rose',
            '2027-03-21': 'red', '2027-03-26': 'red', '2027-03-28': 'white', '2027-05-16': 'red',
            '2027-05-23': 'white', '2027-06-06': 'green', '2027-11-21': 'white', '2027-11-28': 'purple',
            '2027-12-12': 'rose', '2027-12-25': 'white',
        });
    });
    test('Las fiestas prevalecen o se trasladan según su rango', () => {
        check({
            '2027-03-25': 'white', // Jueves Santo
            '2027-04-05': 'white', // Anunciación, trasladada
            '2028-03-19': 'purple', '2028-03-20': 'white', // San José cae en domingo de Cuaresma
            '2027-02-22': 'white', '2027-02-23': 'purple', // fiesta y memoria en Cuaresma
            '2025-09-14': 'red', '2025-11-02': 'purple', '2026-09-20': 'green',
        });
    });
}

{
    test('La misa solemne de Nochebuena es blanca, aunque el día sea morado', () => {
        const colorOf = (date, type) => getMassLiturgy({ date, type }).color;
        assert(getLiturgicalDay('2026-12-24').color === 'purple', 'El día debe seguir morado');
        assert(colorOf('2026-12-24', 'solemne') === 'white', 'Nochebuena');
        assert(colorOf('2028-12-24', 'ordinaria') === 'purple', 'IV Domingo de Adviento');
        assert(colorOf('2027-06-06', 'solemne') === 'white', 'Solemne en día verde');
        assert(colorOf('2027-05-16', 'solemne') === 'red', 'Pentecostés');
    });
}

console.log('\n8. Directorio: estado, fechas y registro\n');
{
    test('Los acólitos antiguos quedan activos', () => {
        const person = normalizeAcolyte({ id: 'x', name: 'Ana', isAdult: true });
        assert(person.active === true && person.since === '' && person.updatedAt === null, JSON.stringify(person));
    });
    test('La fecha de actualización solo cambia si cambian los datos', () => {
        const person = { ...createAcolyte({ name: ' Ana  Ruiz ', isAdult: true }), updatedAt: 'antes' };
        assert(person.name === 'Ana Ruiz', person.name);
        assert(changeAcolyte(person, { active: true }) === person, 'Cambió sin motivo');
        assert(changeAcolyte(person, { active: false }).updatedAt !== 'antes', 'No se actualizó');
    });
    test('Quien vuelve tras estar inactivo no recibe turnos de más', () => {
        const [away, ...rest] = ALL;
        const [first] = confirmNext([], { acolytes: rest });
        const people = history([first], { acolytes: ALL });
        const group = people.filter((p) => p.isAdult === away.isAdult && p.id !== away.id);
        const mean = group.reduce((sum, p) => sum + p.load, 0) / group.length;
        assert(!first.participants.some((p) => p.id === away.id), 'Figura en el calendario');
        assert(Math.abs(people.find((p) => p.id === away.id).load - mean) < 0.001, 'No parte de la media');
    });
    test('La lista se puede pegar desde Excel, con o sin estado y fecha', () => {
        const { added, errors } = parseList(
            'Nombre\tApellido\tClasificación\nAna\tRuiz\tMayor\r\nLuis;Paz;Menor;Inactivo;9/3/2025\n\nEva,Gil,Otro\nLeo,Sol,Mayor,Activo,31/2/2025'
        );
        assert(added.length === 2 && added[0].active && !added[1].active, 'Estados incorrectos');
        assert(added[1].since === '2025-03-09', added[1].since);
        assert(errors.length === 2 && errors[0].startsWith('Línea 5'), errors.join(' | '));
    });
    test('Importar de nuevo actualiza en vez de duplicar, y no borra lo que falta', () => {
        const { added } = parseList('Ana,Ruiz,Mayor,Inactivo,2025-03-09\nLuis,Paz,Menor');
        const same = parseList(formatList(added), added);
        assert(same.added.length === 0 && same.updated.length === 0, 'El CSV exportado no coincide');
        const { updated } = parseList('ANA, ruíz, Menor', added);
        assert(updated.length === 1 && updated[0].id === added[0].id, 'No encontró a la persona');
        assert(!updated[0].isAdult && !updated[0].active && updated[0].since === '2025-03-09', 'Perdió datos');
    });
    test('El enlace de registro conserva los datos y descarta lo que no es válido', () => {
        const data = { name: 'Valeria & Iris Núñez #1', isAdult: false, since: '2025-03-09' };
        const hashOf = (link) => link.slice(link.indexOf('#'));
        assert(JSON.stringify(parseRequest(hashOf(getRequestLink('https://x.org/', data)))) === JSON.stringify(data), 'No coincide');
        assert(parseRequest('#alta?nombre=&categoria=mayor') === null, 'Acepta un nombre vacío');
        assert(parseRequest('#alta?nombre=Ana&categoria=x') === null, 'Acepta otra categoría');
        assert(parseRequest('#alta?nombre=Ana&categoria=mayor&desde=hoy').since === '', 'Acepta otra fecha');
        assert(parseRequest('') === null, 'Acepta una dirección normal');
    });
}

console.log('\n9. Calendario exportado\n');
{
    const schedules = confirmNext([]);
    const masses = getAllMasses(schedules);
    const scope = createExportScope({ title: 'Prueba', masses, schedules, directory: ALL });
    const measure = (text, size) => text.length * size * 0.19; // aproximado: basta para comprobar la distribución
    const layout = (format, pageHeight) => createCalendarLayout({ scope, format, measure, pageHeight });

    test('Cada persona tiene un color distinto, el mismo en todos los calendarios', () => {
        const fills = ALL.map((p) => scope.colors.get(p.id).fill);
        assert(new Set(fills).size === ALL.length, 'Hay colores repetidos');
        assert(new Set(PALETTE.map((c) => c.fill)).size === PALETTE.length, 'Paleta con repetidos');
        const other = getPersonColors([...ALL, { id: 'nuevo' }], [{ id: 'eliminado' }]);
        assert(ALL.every((p) => other.get(p.id).fill === scope.colors.get(p.id).fill), 'Cambian al añadir a alguien');
        assert(other.has('eliminado'), 'Falta quien ya no está en el directorio');
    });
    ['list', 'calendar'].forEach((format) =>
        test(`El formato ${format} muestra a todos y no se sale de la página`, () => {
            const seats = masses.reduce((sum, mass) => sum + mass.team.length, 0);
            const fills = new Set(PALETTE.map((c) => c.fill));
            [undefined, 279.4].forEach((pageHeight) => {
                const pages = layout(format, pageHeight);
                const items = pages.flatMap((page) => page.items.map((item) => ({ ...item, page })));
                const cells = items.filter((item) => item.type === 'rect' && fills.has(item.fill));
                assert(cells.length === seats, `${cells.length} celdas para ${seats} puestos`);
                items.filter((item) => item.type === 'rect').forEach(({ x, y, w, h, page }) =>
                    assert(x >= 0 && x + w <= PAGE_WIDTH && y >= 0 && y + h <= page.height - 5, 'Una celda se sale')
                );
            });
        })
    );
}

// ─── Reporte final ───────────────────────────────────────────────────────────

console.log('\n' + '─'.repeat(50));
console.log(`\nResultado: ${passed} tests pasados, ${failed} fallidos\n`);

if (failed === 0) {
    console.log('¡Todos los invariantes del algoritmo se cumplen!\n');
} else {
    console.log('Hay invariantes fallidos. Revisar los detalles arriba.\n');
    process.exit(1);
}
