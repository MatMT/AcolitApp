import { useState } from 'react';
import PropTypes from 'prop-types';
import { Check, Copy, FileSpreadsheet, FileText, Share2 } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';
import { Field, inputClass, Select } from './ui/fields';
import { createExportScope, getExportScopes } from '../services/scheduleModel';
import { createCalendarText } from '../services/calendarText';
import { canShareFiles, createFile, downloadFile, shareFile } from '../services/files';

// Las librerías de PDF y Excel pesan: solo se descargan al exportar
const createPDF = async (scope) => {
    const { createCalendarPDF } = await import('../services/pdfExport');
    return createFile(createCalendarPDF(scope), `acolitos ${scope.title}`, 'pdf');
};
const createExcel = async (scope) => {
    const { createCalendarExcel } = await import('../services/excelExport');
    return createFile(await createCalendarExcel(scope), `acolitos ${scope.title}`, 'xlsx');
};

/** Exporta un mes o un período completo */
export const ExportSheet = ({ schedules, initialValue, onClose }) => {
    const { months, periods } = getExportScopes(schedules);
    const [value, setValue] = useState(initialValue);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const [copied, setCopied] = useState(false);
    const [manualText, setManualText] = useState('');

    const option = [...months, ...periods].find((o) => o.value === value) ?? months[0];
    const scope = createExportScope({ title: option.label, masses: option.masses, schedules });

    const run = async (action) => {
        setBusy(true);
        setFailed(false);
        try {
            await action();
        } catch (error) {
            console.error('No se pudo exportar:', error);
            setFailed(true);
        }
        setBusy(false);
    };

    const handleCopy = async () => {
        const text = createCalendarText(scope);
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            // Sin permiso o sin https no hay portapapeles: se muestra para copiarlo a mano
            setManualText(text);
        }
    };

    const handleChange = (next) => {
        setValue(next);
        setCopied(false);
        setManualText('');
    };

    return (
        <Sheet title="Exportar" onClose={onClose}>
            <div className="space-y-5">
                <Select label="Qué exportar" value={option.value} onChange={handleChange}>
                    <optgroup label="Un mes">
                        {months.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
                    <optgroup label="Un período completo">
                        {periods.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </optgroup>
                </Select>

                <div className="grid gap-3">
                    {canShareFiles() && (
                        <Button icon={Share2} disabled={busy} onClick={() => run(async () => shareFile(await createPDF(scope)))}>
                            Compartir PDF
                        </Button>
                    )}
                    <Button
                        variant={canShareFiles() ? 'secondary' : 'primary'}
                        icon={FileText}
                        disabled={busy}
                        onClick={() => run(async () => downloadFile(await createPDF(scope)))}
                    >
                        Descargar PDF
                    </Button>
                    <Button variant="secondary" icon={FileSpreadsheet} disabled={busy} onClick={() => run(async () => downloadFile(await createExcel(scope)))}>
                        Descargar Excel
                    </Button>
                    <Button variant="secondary" icon={copied ? Check : Copy} onClick={handleCopy}>
                        {copied ? 'Texto copiado' : 'Copiar como texto'}
                    </Button>
                </div>

                {manualText && (
                    <Field label="Copia el texto desde aquí">
                        <textarea readOnly rows={8} value={manualText} onFocus={(e) => e.target.select()} className={`${inputClass} py-2`} />
                    </Field>
                )}
                {failed && (
                    <p role="alert" className="text-sm font-medium text-red-700">
                        No se pudo crear el archivo. Inténtalo de nuevo.
                    </p>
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
