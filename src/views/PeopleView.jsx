import { useState } from 'react';
import PropTypes from 'prop-types';
import { ChevronRight, FileUp, Plus, Users } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { inputClass } from '../components/ui/fields';
import { EmptyState, ViewHeader } from '../components/ui/layout';
import { InviteSheet } from '../components/InviteSheet';
import { ListSheet } from '../components/ListSheet';
import { PersonForm } from '../components/PersonForm';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { simplifyName } from '../services/acolyteModel';

const rowClass = 'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left -outline-offset-2 hover:bg-zinc-50';

const Person = ({ person, isMarking, onEdit, onToggle }) => {
    const name = (
        <span className="min-w-0 flex-1 break-words font-medium">
            {person.name}
            {(isMarking || !person.active) && (
                <span className="block text-sm font-normal text-zinc-600">{person.isAdult ? 'Mayor' : 'Menor'}</span>
            )}
        </span>
    );
    if (isMarking) {
        return (
            <label className={`${rowClass} cursor-pointer`}>
                {name}
                <span className="text-sm text-zinc-600">{person.active ? 'Activo' : 'Inactivo'}</span>
                <input type="checkbox" checked={person.active} onChange={onToggle} className="h-6 w-6 shrink-0 accent-brand-700" />
            </label>
        );
    }
    return (
        <button type="button" onClick={onEdit} className={rowClass}>
            {name}
            <span className="shrink-0 text-sm tabular-nums text-zinc-600">
                {person.participations} {person.participations === 1 ? 'turno' : 'turnos'}
            </span>
            <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-zinc-400" />
        </button>
    );
};

Person.propTypes = {
    person: PropTypes.object.isRequired,
    isMarking: PropTypes.bool.isRequired,
    onEdit: PropTypes.func.isRequired,
    onToggle: PropTypes.func.isRequired,
};

/** @param {Object} request - Alta que llegó por enlace, pendiente de revisar (opcional) */
export const PeopleView = ({ request, onRequestDone }) => {
    const { acolytes, updateAcolyte } = useAcolyteStore();
    const { getHistory } = useScheduleStore();
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null); // null, 'new' o un acólito
    const [open, setOpen] = useState(null); // null, 'list' o 'invite'
    const [isMarking, setIsMarking] = useState(false);

    const found = getHistory(acolytes)
        .filter((person) => simplifyName(person.name).includes(simplifyName(search)))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    // Al marcar estados la lista no se reordena, para no perder de vista a quien se acaba de tocar
    const groups = (
        isMarking
            ? [['Quiénes están activos', found]]
            : [
                  ['Mayores', found.filter((person) => person.active && person.isAdult)],
                  ['Menores', found.filter((person) => person.active && !person.isAdult)],
                  ['Inactivos', found.filter((person) => !person.active)],
              ]
    ).filter(([, people]) => people.length > 0);

    return (
        <>
            <ViewHeader title="Acólitos">
                <Button variant="secondary" icon={FileUp} onClick={() => setOpen('list')}>Lista</Button>
                <Button icon={Plus} onClick={() => setEditing('new')}>Añadir</Button>
            </ViewHeader>

            {acolytes.length === 0 ? (
                <EmptyState icon={Users} title="Todavía no hay acólitos" text="Añádelos uno a uno, pega tu lista desde Excel o comparte el formulario de registro.">
                    <div className="grid gap-3">
                        <Button icon={FileUp} onClick={() => setOpen('list')}>Importar lista</Button>
                        <Button variant="secondary" onClick={() => setOpen('invite')}>Compartir formulario</Button>
                    </div>
                </EmptyState>
            ) : (
                <>
                    <input
                        type="search"
                        aria-label="Buscar acólito"
                        placeholder="Buscar por nombre"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={inputClass}
                    />
                    <div className="mb-4 mt-1 flex items-center justify-between gap-3">
                        <p className="text-sm text-zinc-600">
                            {acolytes.filter((a) => a.active).length} activos de {acolytes.length}
                        </p>
                        <Button variant="ghost" onClick={() => setIsMarking(!isMarking)} className="-mr-3 text-brand-700">
                            {isMarking ? 'Listo' : 'Cambiar estados'}
                        </Button>
                    </div>
                    {groups.length === 0 && <p className="text-sm text-zinc-600">Nadie coincide con la búsqueda.</p>}
                    <div className="space-y-6">
                        {groups.map(([label, people]) => (
                            <section key={label}>
                                <h2 className="mb-2 font-bold">
                                    {label} {!isMarking && <span className="font-normal text-zinc-600">{people.length}</span>}
                                </h2>
                                <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
                                    {people.map((person) => (
                                        <li key={person.id}>
                                            <Person
                                                person={person}
                                                isMarking={isMarking}
                                                onEdit={() => setEditing(person)}
                                                onToggle={() => updateAcolyte({ id: person.id, active: !person.active })}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                </>
            )}

            {editing === 'new' && (
                <PersonForm
                    onInvite={() => {
                        setEditing(null);
                        setOpen('invite');
                    }}
                    onClose={() => setEditing(null)}
                />
            )}
            {editing && editing !== 'new' && <PersonForm person={editing} onClose={() => setEditing(null)} />}
            {request && <PersonForm key={request.name} request={request} onClose={onRequestDone} />}
            {open === 'list' && <ListSheet onClose={() => setOpen(null)} />}
            {open === 'invite' && <InviteSheet onClose={() => setOpen(null)} />}
        </>
    );
};

PeopleView.propTypes = { request: PropTypes.object, onRequestDone: PropTypes.func.isRequired };
