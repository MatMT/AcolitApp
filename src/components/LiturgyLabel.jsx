import PropTypes from 'prop-types';
import { COLOR_LABELS, getLiturgicalDay } from '../services/liturgy';

/** Celebración y color de un día. El color también va escrito, para quien no lo distinga. */
export const LiturgyLabel = ({ date, color, prefix, className = '' }) => {
    const day = getLiturgicalDay(date);
    const shown = color ?? day.color;
    return (
        <p className={`flex items-start gap-2 text-xs leading-4 text-zinc-600 ${className}`}>
            <span
                data-liturgy={shown}
                aria-hidden="true"
                className={`mt-0.5 h-3 w-3 shrink-0 rounded-full border border-brand-600 ${shown === 'white' ? 'bg-white' : 'bg-brand-600'}`}
            />
            <span>
                {prefix && <span className="font-semibold">{prefix}: </span>}
                {day.name}. {COLOR_LABELS[shown]}
            </span>
        </p>
    );
};

LiturgyLabel.propTypes = {
    date: PropTypes.string.isRequired,
    color: PropTypes.oneOf(Object.keys(COLOR_LABELS)),
    prefix: PropTypes.string,
    className: PropTypes.string,
};
