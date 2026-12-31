import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Download, Trash2, Upload } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { createFile, downloadFile } from '../services/files';

/** Importar, exportar o vaciar la lista de acólitos */
export const ListSheet = ({ onClose }) => {
    const { acolytes, importFromCSV, getCSV, clearAcolytes } = useAcolyteStore();
    const { updateSettings } = useScheduleStore();
    const [result, setResult] = useState(null);
    const inputRef = useRef(null);

    const handleFile = async (event) => {
        const file = event.target.files[0];
        event.target.value = ''; // permite volver a elegir el mismo archivo
        if (file) setResult(await importFromCSV(await file.text()));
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
                <div>
                    <p className="text-sm text-zinc-600">
                        Para importar, usa un archivo CSV con tres columnas. Los nuevos se suman a los que ya tienes.
                    </p>
                    <pre className="mt-3 overflow-x-auto rounded-lg bg-zinc-100 p-3 text-sm">
                        {'Nombre,Apellido,Clasificación\nJuan,Pérez,Mayor\nMaría,González,Menor'}
                    </pre>
                </div>
                <div className="grid gap-3">
                    <input ref={inputRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
                    <Button icon={Upload} onClick={() => inputRef.current.click()}>Importar CSV</Button>
                    <Button variant="secondary" icon={Download} disabled={acolytes.length === 0} onClick={handleExport}>
                        Descargar CSV
                    </Button>
                    <Button variant="danger" icon={Trash2} disabled={acolytes.length === 0} onClick={handleClear}>
                        Eliminar a todos
                    </Button>
                </div>
                {result && (
                    <div role="status" className="text-sm">
                        <p className={`font-semibold ${result.success ? 'text-brand-700' : 'text-red-700'}`}>
                            {result.success ? `Importados: ${result.imported}` : 'No se importó a nadie'}
                        </p>
                        {result.errors && (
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
