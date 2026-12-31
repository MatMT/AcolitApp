import PropTypes from 'prop-types';
import { twMerge } from 'tailwind-merge';

const VARIANTS = {
    primary: 'bg-brand-700 text-white hover:bg-brand-800',
    secondary: 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100',
    ghost: 'text-zinc-700 hover:bg-zinc-100',
    danger: 'text-red-700 hover:bg-red-50',
};

export const Button = ({ variant = 'primary', icon: Icon, children, className, ...props }) => (
    <button
        type="button"
        className={twMerge(
            'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm sm:px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            VARIANTS[variant],
            className
        )}
        {...props}
    >
        {Icon && <Icon size={18} aria-hidden="true" className="shrink-0" />}
        {children}
    </button>
);

Button.propTypes = {
    variant: PropTypes.oneOf(Object.keys(VARIANTS)),
    icon: PropTypes.elementType,
    children: PropTypes.node,
    className: PropTypes.string,
};

/** Botón solo con icono: `label` es obligatorio para lectores de pantalla */
export const IconButton = ({ icon: Icon, label, className, ...props }) => (
    <button
        type="button"
        aria-label={label}
        title={label}
        className={twMerge(
            'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-30',
            className
        )}
        {...props}
    >
        <Icon size={20} aria-hidden="true" />
    </button>
);

IconButton.propTypes = {
    icon: PropTypes.elementType.isRequired,
    label: PropTypes.string.isRequired,
    className: PropTypes.string,
};
