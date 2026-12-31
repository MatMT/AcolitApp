import { useId } from 'react';
import PropTypes from 'prop-types';
import { ChevronDown, Minus, Plus } from 'lucide-react';
import { IconButton } from './Button';

export const inputClass =
    'block min-h-11 w-full min-w-0 appearance-none rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 placeholder:text-zinc-500';

export const Field = ({ label, children }) => (
    <label className="block min-w-0">
        <span className="mb-1.5 block text-sm font-semibold text-zinc-700">{label}</span>
        {children}
    </label>
);

Field.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

export const Select = ({ label, value, onChange, children }) => (
    <Field label={label}>
        <span className="relative block">
            <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} truncate pr-10`}>
                {children}
            </select>
            <ChevronDown size={20} aria-hidden="true" className="pointer-events-none absolute right-3 top-3 text-zinc-600" />
        </span>
    </Field>
);

Select.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    children: PropTypes.node,
};

export const Stepper = ({ label, value, min = 0, max, onChange }) => (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-zinc-700">{label}</span>
        <div className="flex items-center rounded-lg border border-zinc-300 bg-white">
            <IconButton icon={Minus} label={`Menos: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} />
            <span aria-live="polite" className="w-8 text-center text-lg font-bold tabular-nums">{value}</span>
            <IconButton icon={Plus} label={`Más: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} />
        </div>
    </div>
);

Stepper.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.number.isRequired,
    min: PropTypes.number,
    max: PropTypes.number.isRequired,
    onChange: PropTypes.func.isRequired,
};

/** Elección única entre pocas opciones */
export const Segmented = ({ label, options, value, onChange }) => {
    const name = useId();
    return (
        <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-semibold text-zinc-700">{label}</legend>
            <div className="flex rounded-lg border border-zinc-300 bg-white p-1">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className="flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-center text-sm font-semibold text-zinc-700 has-[:checked]:bg-brand-700 has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600"
                    >
                        <input
                            type="radio"
                            name={name}
                            checked={value === option.value}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
};

Segmented.propTypes = {
    label: PropTypes.string.isRequired,
    options: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string, label: PropTypes.string })).isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
};
