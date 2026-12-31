import { useState } from 'react';
import PropTypes from 'prop-types';
import { Trash2, UserPen } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass, Segmented } from './ui/fields';
import { CATEGORIES, STATES } from './categories';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { findByName } from '../services/acolyteModel';
import { formatDate, toDateKey } from '../services/dates';

const LONG_DATE = { day: 'numeric', month: 'long', year: 'numeric' };

/**
 * Alta y edición de un acólito.
 * @param {Object} person - A quién se edita (opcional)
 * @param {Object} request - Datos que envió el propio acólito, para revisarlos antes de añadirlo (opcional)
 */
export const PersonForm = ({ person, request, onInvite, onClose }) => {
    const { acolytes, addAcolyte, updateAcolyte, deleteAcolyte } = useAcolyteStore();
    const { renameParticipant } = useScheduleStore();
    const initial = person ?? request;
    const [name, setName] = useState(initial?.name ?? '');
    const [category, setCategory] = useState(initial?.isAdult ? 'adult' : 'minor');
    const [state, setState] = useState(person?.active === false ? 'inactive' : 'active');
    const [since, setSince] = useState(initial?.since ?? '');

    const today = toDateKey(new Date());
    const served = [...(person?.served ?? [])].sort();
    const lastServed = served.filter((date) => date <= today).at(-1);
    const upcoming = served.filter((date) => date > today).length;
    const namesake = name.trim() ? findByName(acolytes, name) : undefined;
    const isDuplicated = Boolean(namesake) && namesake.id !== person?.id;

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!name.trim()) return;
        const changes = { name, isAdult: category === 'adult', active: state === 'active', since };
        const saved = person ? await updateAcolyte({ id: person.id, ...changes }) : await addAcolyte(changes);
        if (!saved) return;
        if (person) await renameParticipant(person.id, name.trim().replace(/\s+/g, ' '));
        onClose();
    };

    const handleDelete = async () => {
        const question = `¿Eliminar a ${person.name}? Seguirá apareciendo en los calendarios ya confirmados. Si solo dejó de servir por un tiempo, es mejor marcarlo como inactivo.`;
        if (window.confirm(question) && (await deleteAcolyte(person.id))) onClose();
    };

    const title = person ? 'Editar acólito' : request ? 'Revisar registro' : 'Añadir acólito';

    return (
        <Sheet title={title} onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-5">
                {onInvite && (
                    <Button variant="secondary" icon={UserPen} onClick={onInvite} className="w-full">Que lo llene el acólito</Button>
                )}
                <Field label="Nombre completo">
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={100}
                        autoComplete="off"
                        autoCapitalize="words"
                        className={inputClass}
                    />
                </Field>
                {isDuplicated && (
                    <p role="alert" className="text-sm font-medium text-red-700">Ya hay alguien con ese nombre en la lista.</p>
                )}
                <Segmented label="Categoría" options={CATEGORIES} value={category} onChange={setCategory} />
                <div>
                    <Segmented label="Estado" options={STATES} value={state} onChange={setState} />
                    {state === 'inactive' && (
                        <p className="mt-1.5 text-sm text-zinc-600">
                            Conserva su historial, pero no entra en los próximos repartos.
                            {upcoming > 0 && (
                                <span className="font-medium text-red-700">
                                    {' '}Aún tiene {upcoming === 1 ? '1 turno próximo' : `${upcoming} turnos próximos`}: cámbialo tocando su nombre en el calendario.
                                </span>
                            )}
                        </p>
                    )}
                </div>
                <Field label="Sirve desde (opcional)">
                    <input type="date" value={since} onChange={(e) => setSince(e.target.value)} className={inputClass} />
                </Field>
                {person && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-zinc-600">Último servicio</dt>
                        <dd className="text-right">{lastServed ? formatDate(lastServed, LONG_DATE) : 'Sin registrar'}</dd>
                        <dt className="text-zinc-600">Datos actualizados</dt>
                        <dd className="text-right">
                            {person.updatedAt ? formatDate(toDateKey(new Date(person.updatedAt)), LONG_DATE) : 'Sin registrar'}
                        </dd>
                    </dl>
                )}
                <Button type="submit" disabled={!name.trim()} className="w-full">
                    {person ? 'Guardar cambios' : 'Añadir'}
                </Button>
                {person && (
                    <Button variant="danger" icon={Trash2} onClick={handleDelete} className="w-full">
                        Eliminar acólito
                    </Button>
                )}
            </form>
        </Sheet>
    );
};

PersonForm.propTypes = {
    person: PropTypes.object,
    request: PropTypes.object,
    onInvite: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};
