/*
 * What: the names of the page scripts.
 * Why:  a page only gets the scripts that its widgets need.
 * How:  a plain list of names; runtime/page.js holds the code of each one in a region with the
 *       same name.
 * Connected files: widgets/*.tsx (ask for a behaviour), runtime/page.js (the code),
 *       export/script.ts (picks the code).
 * Imports: none.
 */
export const BEHAVIORS = ['tabs', 'dialog', 'toggle', 'toast', 'dismiss', 'dropdown', 'menu', 'carousel', 'slider', 'form', 'radio'] as const;
export type Behavior = (typeof BEHAVIORS)[number];
