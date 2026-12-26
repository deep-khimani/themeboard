/*
 * What: the shape of a project, which is everything a user builds.
 * Why:  the store, the saved data, the canvas and the exports all share this one description.
 * How:  a project is a tree of widgets. Each widget keeps its properties and only the styles
 *       the user changed; every other style comes from the theme.
 * Connected files: used by almost every file. model/parse.ts checks untrusted data against it.
 * Imports: none.
 */

/** Screen sizes a style can be set for. Tablet also covers mobile, unless mobile has its own. */
export const BREAKPOINTS = ['desktop', 'tablet', 'mobile'] as const;
export type Breakpoint = (typeof BREAKPOINTS)[number];

/** Every widget that exists. widgets/index.ts must define each of them, or type checking fails. */
export const WIDGET_TYPES = [
  'page',
  // Layout
  'section', 'stack', 'row', 'grid', 'card', 'divider', 'spacer',
  // Typography
  'heading', 'text', 'link', 'list', 'quote', 'code',
  // Forms. CSS is written in this order, so shared parts (button, input, checkbox) come first.
  'form', 'button', 'input', 'textarea', 'select', 'checkbox', 'radio', 'radioGroup', 'switch', 'slider', 'file',
  // Navigation
  'navbar', 'tabs', 'tab', 'breadcrumbs', 'menu', 'dropdown', 'steps',
  // Feedback
  'alert', 'dialog', 'progress', 'spinner', 'skeleton', 'tooltip',
  // Data display
  'accordion', 'accordionItem', 'badge', 'avatar', 'stat', 'table', 'timeline', 'rating', 'chart',
  // Media
  'image', 'icon', 'video', 'audio', 'carousel',
] as const;
export type WidgetType = (typeof WIDGET_TYPES)[number];

/** One entry of a repeating list, for example a link in a navbar. */
export type Item = Record<string, string | number | boolean>;
export type PropValue = string | number | boolean | Item[];
export type Props = Record<string, PropValue>;

/** The user's own style values. A missing key means "use the theme". */
export type StyleValue = string | number | boolean;
export type Styles = Record<string, StyleValue>;

/** One widget on the page, with the widgets inside it. */
export interface WidgetNode {
  id: string;
  type: WidgetType;
  props: Props;
  styles: Partial<Record<Breakpoint, Styles>>;
  children: WidgetNode[];
}

/** The format of saved data. Raise it when old files need converting, and convert in parse.ts. */
export const PROJECT_VERSION = 1;

/** A whole project: what is auto-saved, undone, exported and written to a project file. */
export interface Project {
  version: typeof PROJECT_VERSION;
  name: string;
  theme: string;
  /** Always a widget of type "page" with the id "page". */
  root: WidgetNode;
}
