/*
 * What: turns a project's widget tree into elements.
 * Why:  the canvas, the preview and every export use this one function, so they cannot differ.
 * How:  describePage() first works out names, element ids and scripts for the whole page.
 *       renderPage() then calls each widget's render function and adds what all widgets share:
 *       class names, section names, effects and, while editing, the marks the studio needs.
 * Connected files: widgets/index.ts (the widgets), studio/Canvas.tsx (shows the result),
 *       export/*.ts (write it as code).
 * Imports:
 *   - cloneElement, ReactElement: add attributes to a widget's outer element
 *   - flatten: lists all widgets of the page
 *   - BEHAVIORS, Behavior: names of the page scripts
 *   - WidgetNode: type of a widget in the tree
 *   - anchorId: section name → element id
 *   - RenderContext: what widgets can ask while rendering
 *   - WIDGETS: the widget definitions
 */
import { cloneElement, type ReactElement } from 'react';
import { flatten } from '../model/tree.ts';
import type { WidgetNode } from '../model/types.ts';
import { BEHAVIORS, type Behavior } from '../runtime/behaviors.ts';
import { anchorId } from './common.ts';
import type { RenderContext } from './define.ts';
import { WIDGETS } from './index.ts';

export interface PageInfo {
  /** All widgets in page order. */
  nodes: WidgetNode[];
  /** Widget id → a readable name that is unique on the page, such as "button-2". */
  names: Map<string, string>;
  /** Widget id → the element id it gets. Only for widgets that something points to. */
  ids: Map<string, string>;
  /** The page scripts that the widgets need. */
  behaviors: Behavior[];
  /** The effect classes in use, such as "ui-hover-lift". */
  effects: Set<string>;
}

/** The effect classes of one widget. */
function effectsOf({ props }: WidgetNode): string[] {
  return [props.hover && props.hover !== 'none' && `ui-hover-${props.hover}`, props.enter && props.enter !== 'none' && `ui-enter-${props.enter}`].filter(
    (name) => typeof name === 'string',
  );
}

/** Works out everything about a page that no widget can know on its own. */
export function describePage(root: WidgetNode): PageInfo {
  const nodes = flatten(root);

  // Section names become element ids. When two are the same, the first one wins.
  const ids = new Map<string, string>();
  const taken = new Set<string>(['page']);
  for (const node of nodes) {
    const anchor = anchorId(node.props.anchor);
    if (anchor && !taken.has(anchor)) {
      ids.set(node.id, anchor);
      taken.add(anchor);
    }
  }

  // "radioGroup" → "radio-group-1", "radio-group-2", ... without clashing with a section name.
  const names = new Map([[root.id, 'page']]);
  const counts = new Map<string, number>();
  for (const { id, type } of nodes.slice(1)) {
    const base = type.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    let count = counts.get(base) ?? 0;
    do count++;
    while (taken.has(`${base}-${count}`));
    counts.set(base, count);
    names.set(id, `${base}-${count}`);
  }

  // Dialogs and other targets of a button need an id to be found by.
  for (const { type, props } of nodes) {
    for (const [key, field] of Object.entries(WIDGETS[type].fields)) {
      const target = props[key];
      if (field.kind !== 'target' || typeof target !== 'string' || ids.has(target)) continue;
      const name = names.get(target);
      if (name) ids.set(target, name);
    }
  }

  const needed = new Set(nodes.flatMap(({ type, props }) => WIDGETS[type].behaviors?.(props) ?? []));
  return { nodes, names, ids, behaviors: BEHAVIORS.filter((name) => needed.has(name)), effects: new Set(nodes.flatMap(effectsOf)) };
}

export interface RenderOptions {
  theme: string;
  /** True on the canvas while editing. */
  editing?: boolean;
  /** Tabs widget id → the id of the tab that the user last worked in (canvas only). */
  openTabs?: Readonly<Record<string, string>>;
}

/** Renders the whole page. */
export function renderPage(info: PageInfo, { theme, editing = false, openTabs = {} }: RenderOptions): ReactElement {
  const ctx: RenderContext = {
    editing,
    edit: (key) => (editing ? { 'data-edit': key } : ({} as Record<string, string>)),
    idOf: (nodeId) => info.ids.get(nodeId),
    nameOf: (nodeId) => info.names.get(nodeId)!,
    isOpenTab: (tab, tabs) => tab === (tabs.children.find((child) => child.id === openTabs[tabs.id]) ?? tabs.children[0]),
  };

  /** Renders one widget with everything inside it. */
  const renderNode = (node: WidgetNode, parent?: WidgetNode): ReactElement => {
    const widget = WIDGETS[node.type];
    const name = ctx.nameOf(node.id);
    const element = widget.render({
      p: node.props,
      node,
      parent,
      name,
      ctx,
      children: node.children.map((child) => renderNode(child, node)),
    }) as ReactElement<Record<string, unknown>>;

    // A class of its own only when there is CSS for it: the user's styles or a widget variable.
    const hasCss = Object.keys(node.styles).length > 0 || Object.keys(widget.vars?.(node.props) ?? {}).length > 0;
    const classes = [element.props.className, node.type !== 'page' && hasCss && name, ...effectsOf(node)];
    return cloneElement(element, {
      key: node.id,
      className: classes.filter(Boolean).join(' '),
      id: info.ids.get(node.id) ?? element.props.id,
      hidden: (!editing && node.props.startHidden) || element.props.hidden || undefined,
      ...(editing && {
        'data-node-id': node.id,
        'data-empty': widget.accepts && node.children.length === 0 ? widget.label : undefined,
        'data-starts-hidden': node.props.startHidden || undefined,
        draggable: node.type !== 'page' || undefined,
      }),
    });
  };

  const [root] = info.nodes;
  const page = renderNode(root) as ReactElement<{ children?: unknown }>;
  // Messages appear in this region. It exists from the start, so screen readers notice changes.
  const messages = info.behaviors.includes('toast') && !editing && <div className="ui-toasts" role="status" />;
  return cloneElement(page, { 'data-theme': theme } as object, page.props.children as ReactElement, messages);
}
