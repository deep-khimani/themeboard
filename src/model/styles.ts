/*
 * What: the styles a user can change on a widget, and the CSS they turn into.
 * Why:  themes set every style. This file adds only what the user changed on top of that.
 * How:  STYLE_FIELDS lists each style with its limits. overridesCss() writes one CSS rule per
 *       changed widget and screen size. Values are colours, numbers or fixed choices, never free
 *       text, so nothing a user types can break out of the CSS.
 * Connected files: studio/StylePanel.tsx (inputs), model/parse.ts (checks files),
 *       studio/Canvas.tsx and export/css.ts (use the CSS).
 * Imports:
 *   - WIDGETS: where a widget wants its text, box and gap styles
 *   - types: the project tree and screen sizes
 */
import { WIDGETS } from '../widgets/index.ts';
import { BREAKPOINTS, type Breakpoint, type StyleValue, type Styles, type WidgetNode, type WidgetType } from './types.ts';

/** The preview width of each screen size, and the media queries that go with it. */
export const DEVICES: Record<Breakpoint, { label: string; width: number; media: string; only: string }> = {
  // `media` cascades down: tablet styles also reach mobile. `only` matches that one size.
  desktop: { label: 'Desktop', width: 1280, media: '', only: '(min-width: 901px)' },
  tablet: { label: 'Tablet', width: 768, media: '(max-width: 900px)', only: '(min-width: 601px) and (max-width: 900px)' },
  mobile: { label: 'Mobile', width: 390, media: '(max-width: 600px)', only: '(max-width: 600px)' },
};

/** Styles come in groups. A widget lists the groups or single styles it has (see widgets/define.ts). */
export type StyleGroup = 'text' | 'align' | 'box' | 'gap' | 'size';

interface BaseStyle {
  label: string;
  group: StyleGroup;
  /** The CSS properties it sets. */
  css: readonly string[];
}
export type StyleField = BaseStyle &
  (
    | { kind: 'color' }
    | { kind: 'number'; min: number; max: number; step: number; unit: string }
    | { kind: 'choice'; options: Readonly<Record<string, string>>; values?: Readonly<Record<string, string>> }
  );

/** Every style the inspector offers. */
const FIELDS = {
  // Text. The colour also reaches quiet text inside the widget. Links keep the theme's colour.
  color: { label: 'Text color', group: 'text', css: ['color', '--text', '--muted'], kind: 'color' },
  fontSize: { label: 'Text size', group: 'text', css: ['font-size'], kind: 'number', min: 8, max: 160, step: 1, unit: 'px' },
  fontWeight: { label: 'Weight', group: 'text', css: ['font-weight'], kind: 'choice', options: { '300': 'Light', '400': 'Regular', '500': 'Medium', '600': 'Semibold', '700': 'Bold', '800': 'Extra bold' } },
  // text-align does not move the parts of a flex row, so widgets that are one follow --align.
  textAlign: { label: 'Align text', group: 'align', css: ['text-align', '--align'], kind: 'choice', options: { left: 'Left', center: 'Center', right: 'Right' } },
  lineHeight: { label: 'Line height', group: 'text', css: ['line-height'], kind: 'number', min: 0.8, max: 3, step: 0.05, unit: '' },
  letterSpacing: { label: 'Letter spacing', group: 'text', css: ['letter-spacing'], kind: 'number', min: -0.1, max: 0.5, step: 0.01, unit: 'em' },
  // Box
  background: { label: 'Background', group: 'box', css: ['background'], kind: 'color' },
  borderColor: { label: 'Border color', group: 'box', css: ['border-color'], kind: 'color' },
  borderWidth: { label: 'Border width', group: 'box', css: ['border-width'], kind: 'number', min: 0, max: 20, step: 1, unit: 'px' },
  radius: { label: 'Corner radius', group: 'box', css: ['border-radius'], kind: 'number', min: 0, max: 200, step: 1, unit: 'px' },
  shadow: { label: 'Shadow', group: 'box', css: ['box-shadow'], kind: 'choice', options: { none: 'None', small: 'Small', medium: 'Medium', large: 'Large' }, values: { none: 'none', small: 'var(--shadow-sm)', medium: 'var(--shadow-md)', large: 'var(--shadow-lg)' } },
  paddingX: { label: 'Padding left and right', group: 'box', css: ['padding-left', 'padding-right'], kind: 'number', min: 0, max: 200, step: 1, unit: 'px' },
  paddingY: { label: 'Padding top and bottom', group: 'box', css: ['padding-top', 'padding-bottom'], kind: 'number', min: 0, max: 200, step: 1, unit: 'px' },
  // Space between the widgets inside
  gap: { label: 'Gap between items', group: 'gap', css: ['gap'], kind: 'number', min: 0, max: 200, step: 1, unit: 'px' },
  // Size and outer space
  width: { label: 'Width', group: 'size', css: ['width'], kind: 'number', min: 5, max: 100, step: 1, unit: '%' },
  maxWidth: { label: 'Maximum width', group: 'size', css: ['max-width'], kind: 'number', min: 40, max: 1600, step: 10, unit: 'px' },
  minHeight: { label: 'Minimum height', group: 'size', css: ['min-height'], kind: 'number', min: 0, max: 1200, step: 10, unit: 'px' },
  marginTop: { label: 'Space above', group: 'size', css: ['margin-top'], kind: 'number', min: -200, max: 300, step: 1, unit: 'px' },
  marginBottom: { label: 'Space below', group: 'size', css: ['margin-bottom'], kind: 'number', min: -200, max: 300, step: 1, unit: 'px' },
} as const satisfies Record<string, StyleField>;
export type StyleName = keyof typeof FIELDS;
/** The same table, for names that come from a project. */
export const STYLE_FIELDS: Readonly<Record<string, StyleField>> = FIELDS;

/** Whether the inspector offers a style for a type of widget. */
export function hasStyle(type: WidgetType, key: string): boolean {
  return WIDGETS[type].styles.some((entry) => entry === key || entry === STYLE_FIELDS[key].group);
}

/** The one style that is not CSS from the table above: leave the widget out on a screen size. */
export const HIDE = 'hide';

/** Checks one style value, when a file is read and again when it is written as CSS. */
export function isStyleValue(key: string, value: unknown): value is StyleValue {
  if (key === HIDE) return typeof value === 'boolean';
  const field = STYLE_FIELDS[key];
  if (field.kind === 'color') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  if (field.kind === 'number') return typeof value === 'number' && value >= field.min && value <= field.max;
  return typeof value === 'string' && Object.hasOwn(field.options, value);
}

/** The CSS declarations of one style, for example ["font-size: 20px"]. */
function declarations(key: string, value: StyleValue): string[] {
  const field = STYLE_FIELDS[key];
  const text =
    field.kind === 'number' ? `${value}${field.unit}` : field.kind === 'choice' ? (field.values?.[String(value)] ?? value) : value;
  return field.css.map((property) => `${property}: ${text}`);
}

/** Writes one CSS rule, or nothing when it would be empty. */
function rule(selector: string, lines: string[]): string {
  return lines.length ? `${selector} {\n${lines.map((line) => `  ${line};\n`).join('')}}\n` : '';
}

/** The CSS selector of a widget. The page itself has a fixed class. */
export function selectorOf(node: WidgetNode, name: string): string {
  // Two classes together outrank every widget and theme rule, which use one.
  return node.type === 'page' ? '.page' : `.page .${name}`;
}

/** The rules for one widget's styles at one screen size. */
function stylesCss(node: WidgetNode, name: string, styles: Styles): string {
  const { parts = {} } = WIDGETS[node.type];
  const root = selectorOf(node, name);
  const groups: [StyleGroup, string | undefined][] = [
    ['text', parts.text],
    ['align', parts.align],
    ['box', parts.box],
    ['gap', parts.gap],
    ['size', undefined],
  ];
  // Some widgets want a group on an inner element, for example the box of a text input.
  const bySelector = new Map<string, string[]>();
  for (const [group, part] of groups) {
    const selector = part ? `${root} ${part}` : root;
    const lines = Object.keys(STYLE_FIELDS)
      .filter((key) => STYLE_FIELDS[key].group === group && isStyleValue(key, styles[key]))
      .flatMap((key) => declarations(key, styles[key]));
    // A page background also has to replace the theme's background picture.
    if (node.type === 'page' && group === 'box' && styles.background !== undefined) lines.push('--bg-image: none');
    bySelector.set(selector, [...(bySelector.get(selector) ?? []), ...lines]);
  }
  return [...bySelector].map(([selector, lines]) => rule(selector, lines)).join('');
}

/** Wraps rules in a media query. */
function media(query: string, css: string): string {
  if (!css || !query) return css;
  return `@media ${query} {\n${css.replace(/^(?=.)/gm, '  ')}}\n`;
}

/** All of the user's own styles in the page as CSS. `names` gives each widget its class name. */
export function overridesCss(nodes: WidgetNode[], names: Map<string, string>): string {
  let css = '';
  // Values that a widget's own CSS needs, such as the number of grid columns.
  for (const node of nodes) {
    const name = names.get(node.id)!;
    const vars = Object.entries(WIDGETS[node.type].vars?.(node.props) ?? {});
    css += rule(selectorOf(node, name), vars.map(([key, value]) => `${key}: ${value}`));
  }
  // Desktop first, then tablet, then mobile, so that the smaller size wins.
  for (const breakpoint of BREAKPOINTS) {
    const styled = nodes.filter((node) => node.styles[breakpoint]);
    css += media(
      DEVICES[breakpoint].media,
      styled.map((node) => stylesCss(node, names.get(node.id)!, node.styles[breakpoint]!)).join(''),
    );
  }
  // Hiding works per screen size and does not cascade.
  for (const breakpoint of BREAKPOINTS) {
    const hidden = nodes.filter((node) => node.styles[breakpoint]?.[HIDE] === true);
    css += media(
      DEVICES[breakpoint].only,
      rule(hidden.map((node) => selectorOf(node, names.get(node.id)!)).join(',\n'), hidden.length ? ['display: none'] : []),
    );
  }
  return css;
}
