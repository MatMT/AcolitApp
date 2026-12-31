import { useState } from 'react';
import PropTypes from 'prop-types';
import { Trash2 } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass, Segmented } from './ui/fields';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';

const CATEGORIES = [
    { value: 'adult', label: 'Mayor' },
    { value: 'minor', label: 'Menor' },
];

/** Alta y edición de un acólito */
export const PersonForm = ({ person, onClose }) => {
    const { addAcolyte, updateAcolyte, deleteAcolyte } = useAcolyteStore();
    const { renameParticipant } = useScheduleStore();
    const [name, setName] = useState(person?.name ?? '');
    const [category, setCategory] = useState(person?.isAdult ? 'adult' : 'minor');

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!name.trim()) return;
        const changes = { name, isAdult: category === 'adult' };
        const saved = person ? await updateAcolyte({ id: person.id, ...changes }) : await addAcolyte(changes);
        if (!saved) return;
        if (person) await renameParticipant(person.id, name.trim());
        onClose();
    };

    const handleDelete = async () => {
        const question = `¿Eliminar a ${person.name}? Seguirá apareciendo en los calendarios ya confirmados.`;
        if (window.confirm(question) && (await deleteAcolyte(person.id))) onClose();
    };

    return (
        <Sheet title={person ? 'Editar acólito' : 'Añadir acólito'} onClose={onClose}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <Field label="Nombre completo">
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="off"
                        autoCapitalize="words"
                        className={inputClass}
                    />
                </Field>
                <Segmented label="Categoría" options={CATEGORIES} value={category} onChange={setCategory} />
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

PersonForm.propTypes = { person: PropTypes.object, onClose: PropTypes.func.isRequired };
