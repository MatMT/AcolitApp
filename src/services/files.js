/** Descargar y compartir archivos desde el navegador */

/** "3 ene 2027 – 28 mar 2027" → "3-ene-2027-28-mar-2027" */
const toFileName = (text) =>
    text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

export const createFile = (blob, name, extension) =>
    new File([blob], `${toFileName(name)}.${extension}`, { type: blob.type });

export const downloadFile = (file) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Safari necesita que la dirección siga viva un momento
    setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export const canShareFiles = () =>
    Boolean(navigator.canShare?.({ files: [new File([''], 'prueba.pdf', { type: 'application/pdf' })] }));

/** Copia una imagen PNG. Falla si el navegador no lo permite o la página no va por https. */
export const copyImage = (blob) => navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);

/** Abre el menú de compartir del dispositivo. Cancelarlo no es un error. */
export const shareFile = async (file) => {
    try {
        await navigator.share({ files: [file], title: file.name });
    } catch (error) {
        if (error.name !== 'AbortError') throw error;
    }
};
