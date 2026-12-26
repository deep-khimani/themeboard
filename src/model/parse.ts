/*
 * What: turns the text of a project file, or of the auto-saved copy, into a checked project.
 * Why:  that text is untrusted. It can be damaged, edited by hand or made to do harm.
 * How:  every part is checked, then copied field by field into a fresh project. The first
 *       problem stops the reading and gives a message for the user.
 * Connected files: model/storage.ts and studio/files.ts (read projects), model/schema.ts and
 *       model/styles.ts (check the values), model/tree.ts (nesting rules and limits).
 * Imports:
 *   - THEMES: the themes that exist
 *   - WIDGETS: the widgets that exist and their fields
 *   - readProps: checks a widget's properties
 *   - HIDE, STYLE_FIELDS, isStyleValue: check style values
 *   - canPlace, MAX_DEPTH, MAX_NODES: nesting rules and limits
 *   - types: the project tree
 */
import { THEMES } from '../themes/index.ts';
import { WIDGETS } from '../widgets/index.ts';
import { readProps } from './schema.ts';
import { HIDE, isStyleValue, STYLE_FIELDS } from './styles.ts';
import { canPlace, MAX_DEPTH, MAX_NODES } from './tree.ts';
import { BREAKPOINTS, PROJECT_VERSION, type Project, type Styles, type WidgetNode } from './types.ts';

/** The largest project file that is read, in bytes. Far more than the browser storage holds (about
 *  5 MB), because a full storage is when people are told to save a file. */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const TOO_LARGE = 'It is larger than 50 MB.';
/** The longest project name. */
export const MAX_NAME = 80;

export type ParseResult = { ok: true; project: Project } | { ok: false; error: string };

/** Checks that a value is a plain object, so that its parts can be read. */
function asObject(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${what} is not valid.`);
  return value as Record<string, unknown>;
}

/** Checks the user's own styles of one widget. */
function readStyles(value: unknown, where: string): WidgetNode['styles'] {
  const sizes = asObject(value ?? {}, `${where}: the style list`);
  const result: WidgetNode['styles'] = {};
  for (const breakpoint of BREAKPOINTS) {
    if (sizes[breakpoint] === undefined) continue;
    const given = asObject(sizes[breakpoint], `${where}: the ${breakpoint} style list`);
    const styles: Styles = {};
    // Only known style names are copied over.
    for (const key of [...Object.keys(STYLE_FIELDS), HIDE]) {
      if (!Object.hasOwn(given, key)) continue;
      if (!isStyleValue(key, given[key])) throw new Error(`${where}: the ${breakpoint} style “${key}” is not allowed.`);
      styles[key] = given[key];
    }
    if (Object.keys(styles).length) result[breakpoint] = styles;
  }
  return result;
}

/** Checks one widget and, step by step, everything inside it. */
function readNode(value: unknown, depth: number, ids: Set<string>): WidgetNode {
  if (depth > MAX_DEPTH) throw new Error(`Widgets are nested more than ${MAX_DEPTH} levels deep.`);
  const given = asObject(value, 'A widget');
  const { id, type } = given;
  if (typeof type !== 'string' || !Object.hasOwn(WIDGETS, type)) {
    throw new Error(`It uses an unknown widget${typeof type === 'string' ? ` “${type.slice(0, 40)}”` : ''}.`);
  }
  const { label, fields } = WIDGETS[type as WidgetNode['type']];
  if (typeof id !== 'string' || !/^[a-z0-9]{1,24}$/.test(id) || ids.has(id)) throw new Error(`${label}: its id is missing or used twice.`);
  ids.add(id);
  if (ids.size > MAX_NODES) throw new Error(`It has more than ${MAX_NODES} widgets.`);

  const node: WidgetNode = { id, type: type as WidgetNode['type'], props: {}, styles: readStyles(given.styles, label), children: [] };
  try {
    node.props = readProps(fields, given.props);
  } catch (error) {
    throw new Error(`${label}: ${(error as Error).message}.`, { cause: error });
  }
  const children = given.children ?? [];
  if (!Array.isArray(children)) throw new Error(`${label}: its content is not a list.`);
  for (const item of children) {
    const child = readNode(item, depth + 1, ids);
    // The same nesting rule as on the canvas.
    if (!canPlace(node, child, id)) throw new Error(`${label}: a ${WIDGETS[child.type].label} cannot be inside it.`);
    node.children.push(child);
  }
  return node;
}

/** Checks a whole project. Throws with a message for the user at the first problem. */
function readProject(data: unknown): Project {
  const given = asObject(data, 'The project');
  if (given.version !== PROJECT_VERSION) {
    if (typeof given.version !== 'number') throw new Error('It has no version number, so it is not a project file.');
    throw new Error(
      given.version > PROJECT_VERSION
        ? 'It was made with a newer version of this builder.'
        : 'It was made with an older version of this builder that is no longer supported.',
    );
  }
  if (typeof given.name !== 'string' || given.name.length > MAX_NAME) throw new Error('The project name is missing or too long.');
  if (typeof given.theme !== 'string' || !Object.hasOwn(THEMES, given.theme)) throw new Error('It uses an unknown theme.');
  const root = readNode(given.root, 1, new Set());
  if (root.type !== 'page' || root.id !== 'page') throw new Error('It does not start with a page.');
  return { version: PROJECT_VERSION, name: given.name, theme: given.theme, root };
}

/** Reads a project from text. Never throws: a problem comes back as a message. */
export function parseProject(text: string): ParseResult {
  if (text.length > MAX_FILE_SIZE) return { ok: false, error: TOO_LARGE };
  try {
    return { ok: true, project: readProject(JSON.parse(text)) };
  } catch (error) {
    // A SyntaxError comes from JSON.parse; its text would not help the user.
    return { ok: false, error: error instanceof SyntaxError ? 'It is not valid JSON.' : (error as Error).message };
  }
}

/** Writes a project as text, for saving. */
export function serializeProject(project: Project): string {
  return JSON.stringify(project);
}
