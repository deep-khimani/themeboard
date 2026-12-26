/*
 * What: writes rendered elements as neatly indented HTML or JSX.
 * Why:  people read and edit exported code. This is also the only place where user text enters
 *       a file, so escaping happens here and nowhere else.
 * How:  walks the elements that the widgets return. Attribute names are translated for HTML,
 *       and every text and attribute value is escaped for the language it lands in.
 * Connected files: widgets/render.tsx (makes the elements), export/index.ts (builds the files),
 *       export/export.test.tsx (compares the result with React's own output).
 * Imports: React helpers to recognise elements and fragments.
 */
import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

export type Dialect = 'html' | 'jsx';

/** React attribute names that HTML spells differently, beyond upper and lower case. */
const HTML_NAMES: Readonly<Record<string, string>> = {
  className: 'class',
  htmlFor: 'for',
  defaultValue: 'value',
  defaultChecked: 'checked',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  viewBox: 'viewBox',
};
/** HTML elements that never have content or a closing tag. */
const VOID_TAGS = new Set(['img', 'input', 'hr', 'br']);
/** The shapes inside an icon. In HTML they are the only elements that may close themselves. */
const SVG_SHAPES = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);

/** Escapes text for HTML. The quote only matters inside attributes, and does no harm elsewhere. */
export function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

/** Writes text between JSX tags. Text that JSX would read as code becomes a quoted string. */
function jsxText(text: string): string {
  return /[{}<>&\\]|^\s|\s$|\n/.test(text) ? `{${JSON.stringify(text)}}` : text;
}

/** Writes one attribute, with a space before it, or nothing when it is not set. */
function attribute(name: string, value: unknown, dialect: Dialect): string {
  if (value === undefined || value === null) return '';
  // aria-* and data-* want the words "true" and "false"; other attributes are there or not.
  const spelled = name.startsWith('aria-') || name.startsWith('data-');
  if (typeof value === 'boolean' && !spelled) return value ? ` ${dialect === 'html' ? (HTML_NAMES[name] ?? name.toLowerCase()) : name}` : '';

  if (dialect === 'jsx') {
    if (typeof value === 'object') {
      const pairs = Object.entries(value).map(([key, part]) => `${key}: ${JSON.stringify(part)}`);
      return ` ${name}={{ ${pairs.join(', ')} }}`;
    }
    // Quotes, & and line breaks mean something inside a JSX attribute, so those use a string.
    if (typeof value === 'string' && !/["&\n\r\\]/.test(value)) return ` ${name}="${value}"`;
    return ` ${name}={${JSON.stringify(value)}}`;
  }

  const text =
    typeof value === 'object'
      ? Object.entries(value)
          .map(([key, part]) => `${key}: ${part}`)
          .join('; ')
      : String(value);
  return ` ${HTML_NAMES[name] ?? (spelled ? name : name.toLowerCase())}="${escapeHtml(text)}"`;
}

/** Lists what is inside an element: texts and elements, without the parts React ignores. */
function contentOf(node: ReactNode): (string | ReactElement)[] {
  if (node === null || node === undefined || typeof node === 'boolean') return [];
  if (Array.isArray(node)) return node.flatMap(contentOf);
  if (isValidElement<{ children?: ReactNode }>(node)) return node.type === Fragment ? contentOf(node.props.children) : [node];
  return [String(node)];
}

/** Writes an element and everything inside it, indented by `depth` steps. */
export function markup(element: ReactElement, dialect: Dialect, depth = 0): string {
  const tag = element.type;
  // Widgets must return plain HTML elements; a component would have no code of its own here.
  if (typeof tag !== 'string') throw new Error('Only plain HTML elements can be exported.');
  const { children, ...attributes } = element.props as Record<string, unknown> & { children?: ReactNode };
  const open = `<${tag}${Object.entries(attributes)
    .map(([name, value]) => attribute(name, value, dialect))
    .join('')}`;
  const content = contentOf(children);

  if (VOID_TAGS.has(tag)) return dialect === 'html' ? `${open}>` : `${open} />`;
  if (content.length === 0) return dialect === 'jsx' || SVG_SHAPES.has(tag) ? `${open} />` : `${open}></${tag}>`;

  // Line breaks between texts would show up as spaces, and <pre> shows every space.
  if (tag === 'pre' || content.some((part) => typeof part === 'string')) {
    const inline = content.map((part) =>
      typeof part !== 'string' ? markup(part, dialect, depth) : dialect === 'html' ? escapeHtml(part) : jsxText(part),
    );
    return `${open}>${inline.join('')}</${tag}>`;
  }
  const inner = '  '.repeat(depth + 1);
  const lines = content.map((part) => `${inner}${markup(part as ReactElement, dialect, depth + 1)}`);
  return `${open}>\n${lines.join('\n')}\n${'  '.repeat(depth)}</${tag}>`;
}
