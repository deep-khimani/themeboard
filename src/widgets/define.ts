/*
 * What: the contract every widget follows.
 * Why:  the palette, inspector, canvas, file checks and exports all work from the same
 *       description, so a new widget needs no changes anywhere else.
 * How:  a widget is one object: its name, its editable fields, its CSS and a render function
 *       that returns plain HTML elements. defineWidget() checks render() against the fields.
 * Connected files: widgets/*.tsx (the definitions), widgets/index.ts (collects them),
 *       widgets/render.tsx (calls render).
 * Imports:
 *   - LucideIcon: type of the palette icon
 *   - ReactElement, ReactNode: types of rendered output
 *   - Fields, PropsOf: the editable properties and their value types
 *   - StyleGroup, StyleName: which styles the inspector offers
 *   - Behavior: names of the page scripts
 *   - Props, WidgetNode, WidgetType: the project tree
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import type { Fields, PropsOf } from '../model/schema.ts';
import type { StyleGroup, StyleName } from '../model/styles.ts';
import type { Props, WidgetNode, WidgetType } from '../model/types.ts';
import type { Behavior } from '../runtime/behaviors.ts';

/** The palette's sections, in display order. */
export const CATEGORIES = ['Layout', 'Typography', 'Forms', 'Navigation', 'Feedback', 'Data display', 'Media'] as const;
export type Category = (typeof CATEGORIES)[number];

/** A short way to write a widget with its children: [type, properties, children]. */
export type Seed = readonly [type: WidgetType, props?: Props, children?: readonly Seed[]];

/** What a render function can ask about its surroundings. */
export interface RenderContext {
  /** True on the studio's canvas while editing; false in the preview and in exports. */
  editing: boolean;
  /** Marks the element that shows a text property, so double-click can edit it in place. */
  edit(key: string): Record<string, string>;
  /** The element id of another widget, for example the dialog that a button opens. */
  idOf(nodeId: string): string | undefined;
  /** The readable name of a widget on this page (see RenderArgs.name). */
  nameOf(nodeId: string): string;
  /** Whether a tab is the one that shows. */
  isOpenTab(tab: WidgetNode, tabs: WidgetNode): boolean;
}

/** What a render function receives. */
export interface RenderArgs<P> {
  /** The widget's property values. */
  p: P;
  node: WidgetNode;
  parent: WidgetNode | undefined;
  /** A readable name that is unique on the page, such as "tabs-1". Use it to build element ids. */
  name: string;
  /** The rendered widgets inside this one. */
  children: ReactNode;
  ctx: RenderContext;
}

/** The parts of a widget that do not depend on its field types. */
interface WidgetBase {
  label: string;
  /** Leave the category out for widgets that cannot be added on their own. */
  category?: Category;
  icon: LucideIcon;
  /** Which widgets fit inside: true for all, a list for only those, nothing for none. */
  accepts?: true | readonly WidgetType[];
  /** The only parents this widget may have. */
  parents?: readonly WidgetType[];
  /** The widgets a new one starts with. */
  start?: readonly Seed[];
  /** The styles the inspector offers: whole groups, or single ones where the rest has no effect. */
  styles: readonly (StyleGroup | StyleName)[];
  /** Selectors of inner elements that take a style group. Without one, the outer element does. */
  parts?: { text?: string; align?: string; box?: string; gap?: string };
  /** The page scripts it needs, which may depend on its properties. */
  behaviors?: (props: Props) => readonly Behavior[];
  /** CSS variables that depend on properties, such as the number of columns. */
  vars?: (props: Props) => Record<string, string | number>;
  /** Other widgets whose CSS it uses, for example the button inside a navbar. */
  needs?: readonly WidgetType[];
  css: string;
}

/** A widget as the rest of the app sees it. */
export interface Widget extends WidgetBase {
  fields: Fields;
  render(args: RenderArgs<Props>): ReactElement;
}

/** Declares a widget. TypeScript works out the type of `p` in render() from `fields`. */
export function defineWidget<const F extends Fields>(
  widget: WidgetBase & { fields: F; render(args: RenderArgs<PropsOf<F>>): ReactElement },
): Widget {
  // Safe: stored values are checked against the same fields when a project is loaded.
  return widget as unknown as Widget;
}
