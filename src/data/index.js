import { createLocalRepository } from './localRepository';

/** Único punto donde se decide de dónde salen los datos. */
export const repository = createLocalRepository(window.localStorage);
