import { ExternalLink } from 'lucide-react';

/** Contacto de quien mantiene la app */
export const Footer = () => (
    <footer className="mt-10 border-t border-zinc-200 pt-2 text-center text-sm text-zinc-600">
        ¿Necesitas ayuda?{' '}
        <a
            href="https://me.olabsv.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-700 underline underline-offset-2"
        >
            Soporte en me.olabsv.com
            <ExternalLink size={14} aria-hidden="true" />
        </a>
    </footer>
);
