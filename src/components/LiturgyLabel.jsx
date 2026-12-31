import PropTypes from 'prop-types';
import { COLOR_LABELS } from '../services/liturgy';

/** Celebración y color de un día o una misa. El color también va escrito, para quien no lo distinga. */
export const LiturgyLabel = ({ day: { color, name }, prefix, className = '' }) => (
    <p className={`flex items-start gap-2 text-xs leading-4 text-zinc-600 ${className}`}>
        <span
            data-liturgy={color}
            aria-hidden="true"
            className={`mt-0.5 h-3 w-3 shrink-0 rounded-full border border-brand-600 ${color === 'white' ? 'bg-white' : 'bg-brand-600'}`}
        />
        <span>
            {prefix && <span className="font-semibold">{prefix}: </span>}
            {name}. {COLOR_LABELS[color]}
        </span>
    </p>
);

LiturgyLabel.propTypes = {
    day: PropTypes.shape({
        color: PropTypes.oneOf(Object.keys(COLOR_LABELS)).isRequired,
        name: PropTypes.string.isRequired,
    }).isRequired,
    prefix: PropTypes.string,
    className: PropTypes.string,
};
