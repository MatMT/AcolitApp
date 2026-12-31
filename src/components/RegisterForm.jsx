import { useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from './ui/Button';
import { Field, inputClass, Segmented } from './ui/fields';
import { CATEGORIES } from './categories';

/** Lo que llena el propio acólito. Quien lo usa decide qué hacer con los datos. */
export const RegisterForm = ({ submitLabel, onSubmit }) => {
    const [first, setFirst] = useState('');
    const [last, setLast] = useState('');
    const [category, setCategory] = useState('');
    const [since, setSince] = useState('');
    const isValid = first.trim() && last.trim() && category;

    const handleSubmit = (event) => {
        event.preventDefault();
        if (isValid) onSubmit({ name: `${first} ${last}`, isAdult: category === 'adult', since });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <Field label="Nombres">
                <input value={first} onChange={(e) => setFirst(e.target.value)} maxLength={50} autoComplete="off" autoCapitalize="words" className={inputClass} />
            </Field>
            <Field label="Apellidos">
                <input value={last} onChange={(e) => setLast(e.target.value)} maxLength={49} autoComplete="off" autoCapitalize="words" className={inputClass} />
            </Field>
            <div>
                <Segmented label="Categoría" options={CATEGORIES} value={category} onChange={setCategory} />
                <p className="mt-1.5 text-sm text-zinc-600">Si no sabes cuál te toca, pregunta a tu coordinador.</p>
            </div>
            <Field label="¿Desde cuándo sirves? (opcional)">
                <input type="date" value={since} onChange={(e) => setSince(e.target.value)} className={inputClass} />
            </Field>
            <Button type="submit" disabled={!isValid} className="w-full">{submitLabel}</Button>
        </form>
    );
};

RegisterForm.propTypes = { submitLabel: PropTypes.string.isRequired, onSubmit: PropTypes.func.isRequired };
