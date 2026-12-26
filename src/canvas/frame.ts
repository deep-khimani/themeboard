/*
 * What: the script of the canvas page.
 * Why:  the preview needs the same behaviour as an exported page.
 * How:  hands startPage() to the studio, which calls it once the preview is drawn. While
 *       editing it is never called, so tabs, dialogs and forms stay still.
 * Connected files: canvas.html (loads it), runtime/page.js (the behaviour), studio/Canvas.tsx
 *       (calls it).
 * Imports: startPage, which adds the behaviour to the page.
 */
import { startPage } from '../runtime/page.js';

// The studio reaches into this window, so the function has to be a property of it.
Object.assign(window, { startPage });
