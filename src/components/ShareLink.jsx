import { useState } from 'react';
import PropTypes from 'prop-types';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { Button } from './ui/Button';
import { inputClass } from './ui/fields';

/** Enviar un enlace por WhatsApp o copiarlo */
export const ShareLink = ({ message, link }) => {
    const [copied, setCopied] = useState(null); // null, true o false si no se pudo
    const text = `${message}\n${link}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="grid gap-3">
            <a
                href={`https://wa.me/?text=${encodeURIComponent(text)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800"
            >
                <MessageCircle size={18} aria-hidden="true" />
                Enviar por WhatsApp
            </a>
            <Button variant="secondary" icon={copied ? Check : Copy} onClick={handleCopy}>
                {copied ? 'Copiado' : 'Copiar enlace'}
            </Button>
            {copied === false && (
                <label className="text-sm text-zinc-700">
                    No se pudo copiar solo. Selecciónalo y cópialo:
                    <input readOnly value={link} onFocus={(e) => e.target.select()} className={`${inputClass} mt-1.5`} />
                </label>
            )}
        </div>
    );
};

ShareLink.propTypes = { message: PropTypes.string.isRequired, link: PropTypes.string.isRequired };
