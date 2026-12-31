import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/layout';
import { Footer } from '../components/Footer';
import { RegisterForm } from '../components/RegisterForm';
import { ShareLink } from '../components/ShareLink';
import { getRequestLink } from '../services/acolyteModel';
import { getBaseUrl } from '../useHash';

/** Página que abre el acólito en su teléfono. No guarda nada: prepara el mensaje para su coordinador. */
export const RegisterView = () => {
    const [data, setData] = useState(null);

    return (
        <main className="mx-auto max-w-md px-4 pb-12 pt-8">
            <h1 className="text-2xl font-bold tracking-tight">Registro de acólitos</h1>
            <p className="mb-5 mt-1 text-sm text-zinc-600">
                {data ? 'Falta un paso: envía tus datos a tu coordinador.' : 'Llena tus datos y envíaselos a tu coordinador.'}
            </p>
            <Panel>
                {data ? (
                    <div className="space-y-5">
                        <p>
                            <span className="block font-bold">{data.name}</span>
                            <span className="text-sm text-zinc-600">{data.isAdult ? 'Mayor' : 'Menor'}</span>
                        </p>
                        <ShareLink message={`Hola, soy ${data.name}. Estos son mis datos para la lista de acólitos:`} link={getRequestLink(getBaseUrl(), data)} />
                        <Button variant="ghost" onClick={() => setData(null)} className="w-full">Volver a empezar</Button>
                    </div>
                ) : (
                    <RegisterForm submitLabel="Continuar" onSubmit={setData} />
                )}
            </Panel>
            <Footer />
        </main>
    );
};
