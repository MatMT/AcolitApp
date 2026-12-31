import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Download, Trash2, Upload } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass } from './ui/fields';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { createFile, downloadFile } from '../services/files';

/** Importar, exportar o vaciar la lista de acólitos */
export const ListSheet = ({ onClose }) => {
    const { acolytes, importList, getCSV, clearAcolytes } = useAcolyteStore();
    const { updateSettings } = useScheduleStore();
    const [text, setText] = useState('');
    const [result, setResult] = useState(null);
    const inputRef = useRef(null);

    const handleFile = async (event) => {
        const file = event.target.files[0];
        event.target.value = ''; // permite volver a elegir el mismo archivo
        if (file) setResult(await importList(await file.text()));
    };

    const handlePaste = async () => {
        const summary = await importList(text);
        setResult(summary);
        if (summary.errors.length === 0) setText('');
    };

    const handleExport = () => {
        // La marca inicial hace que Excel reconozca los acentos
        const blob = new Blob(['\uFEFF', getCSV()], { type: 'text/csv;charset=utf-8' });
        downloadFile(createFile(blob, 'lista de acolitos', 'csv'));
    };

    const handleClear = async () => {
        const question = `¿Eliminar a los ${acolytes.length} acólitos? Los calendarios confirmados se conservan, pero al volver a importarlos empezarán con cero turnos.`;
        if (!window.confirm(question)) return;
        if (await clearAcolytes()) {
            await updateSettings({ initialTeam: [] });
            onClose();
        }
    };

    return (
        <Sheet title="Lista de acólitos" onClose={onClose}>
            <div className="space-y-5">
                <div className="space-y-3">
                    <Field label="Pegar lista">
                        <textarea
                            rows={5}
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder={'Juan, Pérez, Mayor\nMaría, González, Menor, Inactivo'}
                            className={`${inputClass} py-2`}
                        />
                    </Field>
                    <p className="text-sm text-zinc-600">
                        Una persona por línea, copiada de Excel o separada por comas: nombre, apellido y clasificación. Si
                        quieres, también estado (Activo o Inactivo) y desde cuándo sirve. Quien ya está en la lista se actualiza.
                    </p>
                    <Button disabled={!text.trim()} onClick={handlePaste} className="w-full">Importar lo pegado</Button>
                </div>
                <div className="grid gap-3">
                    <input ref={inputRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
                    <Button variant="secondary" icon={Upload} onClick={() => inputRef.current.click()}>Importar archivo CSV</Button>
                    <Button variant="secondary" icon={Download} disabled={acolytes.length === 0} onClick={handleExport}>
                        Descargar CSV
                    </Button>
                    <Button variant="danger" icon={Trash2} disabled={acolytes.length === 0} onClick={handleClear}>
                        Eliminar a todos
                    </Button>
                </div>
                {result && (
                    <div role="status" className="text-sm">
                        <p className={`font-semibold ${result.errors.length === 0 ? 'text-brand-700' : 'text-red-700'}`}>
                            Añadidos: {result.added}. Actualizados: {result.updated}.
                        </p>
                        {result.errors.length > 0 && (
                            <ul className="mt-1 list-inside list-disc text-zinc-700">
                                {result.errors.map((error) => <li key={error}>{error}</li>)}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </Sheet>
    );
};

ListSheet.propTypes = { onClose: PropTypes.func.isRequired };
