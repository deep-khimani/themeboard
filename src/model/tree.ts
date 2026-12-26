/*
 * What: operations on the widget tree: find, add, remove, move and copy.
 * Why:  the canvas, the layers list, the keyboard shortcuts and undo all change the page
 *       through these few functions, so the nesting rules hold everywhere.
 * How:  nothing is changed in place. Each function returns a new tree that shares the untouched
 *       parts with the old one, which makes undo cheap.
 * Connected files: model/store.ts (calls them), model/parse.ts (same limits for files),
 *       studio/dnd.ts (asks canPlace), starters/index.ts (builds pages with make).
 * Imports:
 *   - WIDGETS: which widgets fit into which
 *   - Seed: the short way to write a widget
 *   - defaults: starting values of a widget's properties
 *   - PropValue, WidgetNode, WidgetType: the project tree
 */
import type { Seed } from '../widgets/define.ts';
import { WIDGETS } from '../widgets/index.ts';
import { defaults } from './schema.ts';
import type { PropValue, WidgetNode, WidgetType } from './types.ts';

/** Limits for a project. They also apply while editing, so every saved project can be reopened. */
export const MAX_DEPTH = 16;
export const MAX_NODES = 1500;

/** Makes a random id. */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Builds a widget, with its starting properties and children, from the short form. */
export function make([type, props = {}, children]: Seed): WidgetNode {
  const { fields, start = [] } = WIDGETS[type];
  for (const key of Object.keys(props)) {
    // A typing mistake in a starter layout should fail loudly, not silently do nothing.
    if (!Object.hasOwn(fields, key)) throw new Error(`${type} has no property “${key}”`);
  }
  return {
    id: type === 'page' ? 'page' : newId(),
    type,
    props: { ...defaults(fields), ...props },
    styles: {},
    children: (children ?? start).map(make),
  };
}

/** Lists a widget and everything inside it, in page order. */
export function flatten(node: WidgetNode): WidgetNode[] {
  return [node, ...node.children.flatMap(flatten)];
}

/** The widgets from the page down to the one with this id, or an empty list when it is gone. */
export function pathTo(root: WidgetNode, id: string): WidgetNode[] {
  if (root.id === id) return [root];
  for (const child of root.children) {
    const path = pathTo(child, id);
    if (path.length) return [root, ...path];
  }
  return [];
}

/** Finds a widget by id. */
export function find(root: WidgetNode, id: string | null): WidgetNode | undefined {
  return id === null ? undefined : pathTo(root, id).at(-1);
}

/** How many levels a widget has, counting itself. */
function height(node: WidgetNode): number {
  return 1 + Math.max(0, ...node.children.map(height));
}

/** Whether a widget may be put into the widget with id `parentId`. */
export function canPlace(root: WidgetNode, node: WidgetNode, parentId: string): boolean {
  const path = pathTo(root, parentId);
  const parent = path.at(-1);
  if (!parent) return false;
  // Never into itself or into something inside itself.
  if (path.some((step) => step.id === node.id)) return false;
  if (path.length + height(node) > MAX_DEPTH) return false;
  // HTML does not allow a form inside a form, however deep.
  if (path.some((step) => step.type === 'form') && flatten(node).some((inner) => inner.type === 'form')) return false;
  const { accepts } = WIDGETS[parent.type];
  if (accepts !== true && !accepts?.includes(node.type)) return false;
  return WIDGETS[node.type].parents?.includes(parent.type) ?? true;
}

/** Returns the tree with one widget changed. The same tree comes back when nothing changed. */
export function updateNode(root: WidgetNode, id: string, change: (node: WidgetNode) => WidgetNode): WidgetNode {
  if (root.id === id) return change(root);
  const children = root.children.map((child) => updateNode(child, id, change));
  return children.some((child, at) => child !== root.children[at]) ? { ...root, children } : root;
}

/** Puts a widget at a position inside a parent. The caller has checked canPlace. */
export function insertNode(root: WidgetNode, parentId: string, index: number, node: WidgetNode): WidgetNode {
  return updateNode(root, parentId, (parent) => ({ ...parent, children: parent.children.toSpliced(index, 0, node) }));
}

/** Takes a widget, and everything inside it, out of the tree. */
export function removeNode(root: WidgetNode, id: string): WidgetNode {
  const parent = pathTo(root, id).at(-2);
  if (!parent) return root;
  return updateNode(root, parent.id, (node) => ({ ...node, children: node.children.filter((child) => child.id !== id) }));
}

/** Moves a widget to a new place. An impossible move returns the same tree. */
export function moveNode(root: WidgetNode, id: string, parentId: string, index: number): WidgetNode {
  const path = pathTo(root, id);
  const node = path.at(-1);
  const parent = path.at(-2);
  if (!node || !parent || !canPlace(root, node, parentId)) return root;
  const from = parent.children.indexOf(node);
  // `index` counts the widget itself when it stays in the same parent, so step back over it.
  const to = parent.id === parentId && from < index ? index - 1 : index;
  if (parent.id === parentId && from === to) return root;
  return insertNode(removeNode(root, id), parentId, to, node);
}

export type Direction = 'up' | 'down' | 'in' | 'out';

/** Finds where a keyboard move goes, or null when it cannot go that way. */
export function stepTarget(root: WidgetNode, id: string, direction: Direction): { parentId: string; index: number } | null {
  const path = pathTo(root, id);
  const node = path.at(-1);
  const parent = path.at(-2);
  if (!node || !parent) return null;
  const index = parent.children.indexOf(node);
  if (direction === 'up') return index > 0 ? { parentId: parent.id, index: index - 1 } : null;
  // The index counts the widget itself, so one place down is two further.
  if (direction === 'down') return index < parent.children.length - 1 ? { parentId: parent.id, index: index + 2 } : null;
  if (direction === 'out') {
    // The nearest outer widget that takes it; it lands right after the branch it came from.
    for (let level = path.length - 3; level >= 0; level--) {
      if (canPlace(root, node, path[level].id)) {
        return { parentId: path[level].id, index: path[level].children.indexOf(path[level + 1]) + 1 };
      }
    }
    return null;
  }
  // "in": first the container just before it, then the next one down the page, then from the top.
  // Pressing it again and again therefore reaches every container.
  const order = flatten(root);
  const places = order.filter((place) => place.id !== parent.id && canPlace(root, node, place.id));
  const before = index > 0 ? flatten(parent.children[index - 1]) : [];
  const previous = places.find((place) => before.includes(place));
  if (previous) return { parentId: previous.id, index: previous.children.length };
  const next = places.find((place) => order.indexOf(place) > order.indexOf(node)) ?? places[0];
  return next ? { parentId: next.id, index: 0 } : null;
}

/** Copies a widget with everything inside it, under new ids. */
export function copyNode(node: WidgetNode): WidgetNode {
  const ids = new Map(flatten(node).map((inner) => [inner.id, newId()]));
  // A button in the copy opens the dialog in the copy, not the one in the original.
  const newValue = (type: WidgetType, key: string, value: PropValue) => (WIDGETS[type].fields[key]?.kind === 'target' ? (ids.get(String(value)) ?? value) : value);
  const copy = (inner: WidgetNode): WidgetNode => ({
    ...inner,
    id: ids.get(inner.id)!,
    props: {
      ...Object.fromEntries(Object.entries(inner.props).map(([key, value]) => [key, newValue(inner.type, key, value)])),
      // A section name (#pricing) must stay unique on the page.
      ...('anchor' in inner.props && { anchor: '' }),
    },
    children: inner.children.map(copy),
  });
  return copy(node);
}
