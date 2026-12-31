import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { X } from 'lucide-react';
import { IconButton } from './Button';

/** Panel que sube desde abajo en móvil y se centra en escritorio. Se monta solo mientras está abierto. */
export const Sheet = ({ title, onClose, children }) => {
    const ref = useRef(null);

    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
            dialog.close();
        };
    }, []);

    return (
        <dialog
            ref={ref}
            aria-label={title}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => event.target === ref.current && onClose()}
            className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 text-zinc-900 backdrop:bg-black/50 sm:m-auto sm:max-w-md sm:rounded-2xl"
        >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-zinc-200 bg-white py-2 pl-5 pr-2">
                <h2 className="text-lg font-bold">{title}</h2>
                <IconButton icon={X} label="Cerrar" onClick={onClose} />
            </div>
            <div className="p-5">
                {children}
                <div className="pb-safe" />
            </div>
        </dialog>
    );
};

Sheet.propTypes = {
    title: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    children: PropTypes.node,
};
