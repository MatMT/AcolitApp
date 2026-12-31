import { useState } from 'react';
import { ChevronRight, FileUp, Plus, Users } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { inputClass } from '../components/ui/fields';
import { EmptyState, ViewHeader } from '../components/ui/layout';
import { ListSheet } from '../components/ListSheet';
import { PersonForm } from '../components/PersonForm';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';

/** Para buscar sin importar acentos ni mayúsculas */
const simplify = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const PeopleView = () => {
    const { acolytes } = useAcolyteStore();
    const { getHistory } = useScheduleStore();
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null); // null, 'new' o un acólito
    const [isListOpen, setIsListOpen] = useState(false);

    const found = getHistory(acolytes)
        .filter((person) => simplify(person.name).includes(simplify(search.trim())))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const groups = [
        ['Mayores', found.filter((person) => person.isAdult)],
        ['Menores', found.filter((person) => !person.isAdult)],
    ].filter(([, people]) => people.length > 0);

    return (
        <>
            <ViewHeader title="Acólitos">
                <Button variant="secondary" icon={FileUp} onClick={() => setIsListOpen(true)}>Lista</Button>
                <Button icon={Plus} onClick={() => setEditing('new')}>Añadir</Button>
            </ViewHeader>

            {acolytes.length === 0 ? (
                <EmptyState icon={Users} title="Todavía no hay acólitos" text="Añádelos uno a uno o importa un archivo CSV con toda la lista.">
                    <Button icon={FileUp} onClick={() => setIsListOpen(true)}>Importar lista</Button>
                </EmptyState>
            ) : (
                <>
                    <input
                        type="search"
                        aria-label="Buscar acólito"
                        placeholder="Buscar por nombre"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={`${inputClass} mb-5`}
                    />
                    {groups.length === 0 && <p className="text-sm text-zinc-600">Nadie coincide con la búsqueda.</p>}
                    <div className="space-y-6">
                        {groups.map(([label, people]) => (
                            <section key={label}>
                                <h2 className="mb-2 font-bold">
                                    {label} <span className="font-normal text-zinc-600">{people.length}</span>
                                </h2>
                                <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
                                    {people.map((person) => (
                                        <li key={person.id}>
                                            <button
                                                type="button"
                                                onClick={() => setEditing(person)}
                                                className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left -outline-offset-2 hover:bg-zinc-50"
                                            >
                                                <span className="min-w-0 flex-1 break-words font-medium">{person.name}</span>
                                                <span className="shrink-0 text-sm tabular-nums text-zinc-600">
                                                    {person.participations} {person.participations === 1 ? 'turno' : 'turnos'}
                                                </span>
                                                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-zinc-400" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                </>
            )}

            {editing && <PersonForm person={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
            {isListOpen && <ListSheet onClose={() => setIsListOpen(false)} />}
        </>
    );
};
