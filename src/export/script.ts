/*
 * What: the page script of an export.
 * Why:  a page with tabs needs the code for tabs, but not the code for dialogs and forms.
 * How:  takes the text of runtime/page.js, keeps the regions that the page needs and leaves out
 *       the rest. Nothing that a user typed ever becomes part of the script; it stays in the
 *       page's data-attributes and is read from there.
 * Connected files: runtime/page.js (the code), runtime/behaviors.ts (the names of the regions),
 *       export/index.ts (puts the script into the files).
 * Imports:
 *   - pageJs: the text of runtime/page.js
 *   - BEHAVIORS, Behavior: the names of the regions
 */
import { BEHAVIORS, type Behavior } from '../runtime/behaviors.ts';
import pageJs from '../runtime/page.js?raw';

/** The startPage function with only these behaviours, or an empty text when there are none. */
export function pageScript(needed: readonly Behavior[]): string {
  if (needed.length === 0) return '';
  // Git may store the file with Windows line ends. The file's own header starts with "/*", the
  // description of the function with "/**".
  let code = pageJs.replaceAll('\r\n', '\n');
  code = code.slice(code.indexOf('/**')).replace('export function', 'function');
  for (const name of BEHAVIORS) {
    const region = new RegExp(`  // #region ${name}\\n([^]*?)  // #endregion ${name}\\n\\n?`);
    code = code.replace(region, (_all, inside: string) => (needed.includes(name) ? `${inside}\n` : ''));
  }
  return code.trim();
}
