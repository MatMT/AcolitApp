import PropTypes from 'prop-types';

/** Título de sección con sus acciones al lado */
export const ViewHeader = ({ title, children }) => (
    <header className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {children && <div className="flex gap-2">{children}</div>}
    </header>
);

ViewHeader.propTypes = { title: PropTypes.string.isRequired, children: PropTypes.node };

export const Panel = ({ title, children }) => (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
        {title && <h2 className="mb-4 font-bold">{title}</h2>}
        {children}
    </section>
);

Panel.propTypes = { title: PropTypes.string, children: PropTypes.node };

export const EmptyState = ({ icon: Icon, title, text, children }) => (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
        <Icon size={32} aria-hidden="true" className="text-brand-700" />
        <p className="mt-4 font-bold">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-zinc-600">{text}</p>
        {children && <div className="mt-6">{children}</div>}
    </div>
);

EmptyState.propTypes = {
    icon: PropTypes.elementType.isRequired,
    title: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    children: PropTypes.node,
};
