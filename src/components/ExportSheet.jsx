import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Check, Copy, FileSpreadsheet, FileText, Image, Share2 } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass, Segmented, Select } from './ui/fields';
import { useAcolyteStore } from '../store/useAcolyteStore';
import { useScheduleStore } from '../store/useScheduleStore';
import { createExportScope, getExportScopes } from '../services/scheduleModel';
import { createCalendarText } from '../services/calendarText';
import { createCalendarImage } from '../services/imageExport';
import { canShareFiles, copyImage, createFile, downloadFile, shareFile } from '../services/files';

const FORMATS = [
    { value: 'list', label: 'Lista' },
    { value: 'calendar', label: 'Calendario' },
];

const getFileName = (scope) => `acolitos ${scope.title}`;

// Las librerías de PDF y Excel pesan: solo se descargan al exportar
const createPDF = async (scope, format) => {
    const { createCalendarPDF } = await import('../services/pdfExport');
    return createFile(createCalendarPDF(scope, format), getFileName(scope), 'pdf');
};
const createExcel = async (scope) => {
    const { createCalendarExcel } = await import('../services/excelExport');
    return createFile(await createCalendarExcel(scope), getFileName(scope), 'xlsx');
};

/** La imagen se prepara al elegir qué exportar: sirve de vista previa y Safari exige tenerla lista para copiarla */
const useCalendarImage = (scope, format) => {
    const [image, setImage] = useState(null); // { blob, url }
    useEffect(() => {
        let url;
        let isCurrent = true;
        setImage(null);
        createCalendarImage(scope, format)
            .then((blob) => {
                if (!isCurrent) return;
                url = URL.createObjectURL(blob);
                setImage({ blob, url });
            })
            .catch((error) => console.error('No se pudo crear la imagen:', error));
        return () => {
            isCurrent = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [scope, format]);
    return image;
};

/** Exporta un mes o un período completo */
export const ExportSheet = ({ schedules, initialValue, onClose }) => {
    const { acolytes } = useAcolyteStore();
    const { exportFormat: format, updateSettings } = useScheduleStore();
    const { months, periods } = useMemo(() => getExportScopes(schedules), [schedules]);
    const [value, setValue] = useState(initialValue);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(null); // null, 'image' o 'text'
    const [manualText, setManualText] = useState('');

    const option = [...months, ...periods].find((o) => o.value === value) ?? months[0];
    const scope = useMemo(
        () => createExportScope({ title: option.label, masses: option.masses, schedules, directory: acolytes }),
        [option, schedules, acolytes]
    );
    const image = useCalendarImage(scope, format);
    const isBlocked = busy || !image;

    const run = async (action) => {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch (failure) {
            console.error('No se pudo exportar:', failure);
            setError('No se pudo crear el archivo. Inténtalo de nuevo.');
        }
        setBusy(false);
    };

    const createImage = () => createFile(image.blob, getFileName(scope), 'png');

    const handleCopyImage = async () => {
        setError('');
        try {
            await copyImage(image.blob);
            setCopied('image');
        } catch {
            setError('Este navegador no deja copiarla con el botón. Mantén pulsada la imagen, o haz clic derecho, y elige copiar.');
        }
    };

    const handleCopyText = async () => {
        const text = createCalendarText(scope);
        try {
            await navigator.clipboard.writeText(text);
            setCopied('text');
        } catch {
            // Sin permiso o sin https no hay portapapeles: se muestra para copiarlo a mano
            setManualText(text);
        }
    };

    const resetMessages = () => {
        setCopied(null);
        setManualText('');
        setError('');
    };

    return (
        <Sheet title="Exportar" onClose={onClose}>
            <div className="space-y-5">
                <Select
                    label="Qué exportar"
                    value={option.value}
                    onChange={(next) => {
                        setValue(next);
                        resetMessages();
                    }}
                >
                    <optgroup label="Un mes">
                        {months.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
                    <optgroup label="Un período completo">
                        {periods.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
                </Select>
                <Segmented
                    label="Formato"
                    options={FORMATS}
                    value={format}
                    onChange={(next) => {
                        updateSettings({ exportFormat: next });
                        resetMessages();
                    }}
                />

                <div className="max-h-72 min-h-40 overflow-y-auto rounded-lg border border-zinc-300 bg-white">
                    {image && <img src={image.url} alt={`Vista previa del calendario: ${scope.title}`} className="block w-full" />}
                </div>

                <Button icon={copied === 'image' ? Check : Copy} disabled={isBlocked} onClick={handleCopyImage} className="w-full">
                    {copied === 'image' ? 'Imagen copiada' : 'Copiar imagen'}
                </Button>
                {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}

                {canShareFiles() && (
                    <div role="group" aria-label="Compartir">
                        <p className="mb-1.5 text-sm font-semibold text-zinc-700">Compartir</p>
                        <div className="grid grid-cols-2 gap-2">
                            <Button variant="secondary" icon={Share2} disabled={isBlocked} onClick={() => run(() => shareFile(createImage()))}>Imagen</Button>
                            <Button variant="secondary" icon={Share2} disabled={busy} onClick={() => run(async () => shareFile(await createPDF(scope, format)))}>PDF</Button>
                        </div>
                    </div>
                )}
                <div role="group" aria-label="Descargar">
                    <p className="mb-1.5 text-sm font-semibold text-zinc-700">Descargar</p>
                    <div className="grid grid-cols-3 gap-2">
                        <Button variant="secondary" icon={Image} disabled={isBlocked} onClick={() => run(async () => downloadFile(createImage()))}>Imagen</Button>
                        <Button variant="secondary" icon={FileText} disabled={busy} onClick={() => run(async () => downloadFile(await createPDF(scope, format)))}>PDF</Button>
                        <Button variant="secondary" icon={FileSpreadsheet} disabled={busy} onClick={() => run(async () => downloadFile(await createExcel(scope)))}>Excel</Button>
                    </div>
                    <p className="mt-1.5 text-sm text-zinc-600">Excel siempre sale en lista.</p>
                </div>

                <Button variant="ghost" icon={copied === 'text' ? Check : Copy} onClick={handleCopyText} className="w-full">
                    {copied === 'text' ? 'Texto copiado' : 'Copiar como texto'}
                </Button>
                {manualText && (
                    <Field label="Copia el texto desde aquí">
                        <textarea readOnly rows={8} value={manualText} onFocus={(e) => e.target.select()} className={`${inputClass} py-2`} />
                    </Field>
                )}
            </div>
        </Sheet>
    );
};

ExportSheet.propTypes = {
    schedules: PropTypes.array.isRequired,
    initialValue: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
};
