import { useState } from 'react';
import PropTypes from 'prop-types';
import { CircleCheck } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { RegisterForm } from './RegisterForm';
import { ShareLink } from './ShareLink';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { findByName, getRegisterLink } from '../services/acolyteModel';
import { getBaseUrl } from '../useHash';

const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

/** Que el propio acólito llene sus datos: en este dispositivo o desde el suyo */
export const InviteSheet = ({ onClose }) => {
    const { acolytes, addAcolyte } = useAcolyteStore();
    const [step, setStep] = useState('choose'); // choose, form o done
    const [name, setName] = useState('');
    const [duplicated, setDuplicated] = useState(false);

    const handleSubmit = async (data) => {
        const exists = Boolean(findByName(acolytes, data.name));
        setDuplicated(exists);
        if (exists || !(await addAcolyte(data))) return;
        setName(data.name);
        setStep('done');
    };

    if (step === 'form') {
        return (
            <Sheet title="Registro de acólito" onClose={onClose}>
                <RegisterForm submitLabel="Registrarme" onSubmit={handleSubmit} />
                {duplicated && (
                    <p role="alert" className="mt-4 text-sm font-medium text-red-700">
                        Ya hay alguien registrado con ese nombre. Avisa a tu coordinador si hay que corregir algo.
                    </p>
                )}
            </Sheet>
        );
    }

    if (step === 'done') {
        return (
            <Sheet title="Registro de acólito" onClose={onClose}>
                <div role="status" className="py-4 text-center">
                    <CircleCheck size={40} aria-hidden="true" className="mx-auto text-brand-700" />
                    <p className="mt-3 font-bold">Listo, {name}</p>
                    <p className="mt-1 text-sm text-zinc-600">Ya estás en la lista de acólitos.</p>
                </div>
                <div className="mt-4 grid gap-3">
                    <Button onClick={() => setStep('form')}>Registrar a otro</Button>
                    <Button variant="secondary" onClick={onClose}>Terminar</Button>
                </div>
            </Sheet>
        );
    }

    return (
        <Sheet title="Que lo llene el acólito" onClose={onClose}>
            <div className="space-y-6">
                <section>
                    <h3 className="font-bold">En este dispositivo</h3>
                    <p className="mb-3 mt-1 text-sm text-zinc-600">Abre el formulario y préstaselo. Queda añadido al terminar.</p>
                    <Button variant="secondary" onClick={() => setStep('form')} className="w-full">Abrir formulario</Button>
                </section>
                <section>
                    <h3 className="font-bold">Desde su teléfono</h3>
                    <p className="mb-3 mt-1 text-sm text-zinc-600">
                        Envíale el enlace. Al llenarlo te mandará un mensaje con otro enlace: ábrelo aquí para revisar sus
                        datos y añadirlo.
                    </p>
                    {isLocal && (
                        <p className="mb-3 text-sm font-medium text-red-700">
                            La app está abierta solo en este equipo, así que el enlace no funcionará en otro teléfono hasta que la publiques.
                        </p>
                    )}
                    <ShareLink message="Llena tus datos para la lista de acólitos:" link={getRegisterLink(getBaseUrl())} />
                </section>
            </div>
        </Sheet>
    );
};

InviteSheet.propTypes = { onClose: PropTypes.func.isRequired };
