import { ChevronDown } from 'lucide-react';
import { Select } from './ui/fields';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';

/** Elección manual, opcional, del equipo del primer domingo */
export const FirstTeam = () => {
    const acolytes = useAcolyteStore((state) => state.acolytes).filter((a) => a.active);
    const { adults, minors, initialTeam, updateSettings } = useScheduleStore();

    const chosen = initialTeam.map((id) => acolytes.find((a) => a.id === id)).filter(Boolean);

    const renderSlots = (isAdult, seats, label) => {
        const people = acolytes.filter((a) => a.isAdult === isAdult);
        const selected = chosen.filter((a) => a.isAdult === isAdult).slice(0, seats);
        // Un hueco por elegido y uno más para seguir, hasta llenar los puestos
        return Array.from({ length: Math.min(seats, selected.length + 1) }, (_, index) => {
            const current = selected[index]?.id ?? '';
            const handleChange = (id) => {
                const others = chosen.map((a) => a.id).filter((other) => other !== current);
                updateSettings({ initialTeam: id ? [...others, id] : others });
            };
            return (
                <Select key={current || `libre-${label}`} label={`${label} ${index + 1}`} value={current} onChange={handleChange}>
                    <option value="">Automático</option>
                    {people
                        .filter((a) => a.id === current || !chosen.includes(a))
                        .map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </Select>
            );
        });
    };

    return (
        <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-zinc-700 [&::-webkit-details-marker]:hidden">
                <span>
                    Elegir quién sirve el primer domingo
                    {chosen.length > 0 && <span className="ml-2 font-normal text-zinc-600">{chosen.length === 1 ? '1 elegido' : `${chosen.length} elegidos`}</span>}
                </span>
                <ChevronDown size={20} aria-hidden="true" className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid gap-4 pt-3 sm:grid-cols-2">
                {renderSlots(true, adults, 'Mayor')}
                {renderSlots(false, minors, 'Menor')}
            </div>
        </details>
    );
};
