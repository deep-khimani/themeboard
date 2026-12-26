/*
 * What: where a dragged or newly added widget goes.
 * Why:  the canvas, the layers list and the palette share one idea of "here", so dragging and
 *       the keyboard lead to the same places.
 * How:  the browser's own drag and drop moves the pointer. This file remembers what is being
 *       dragged and turns a pointer position into a parent widget and a position inside it.
 *       canPlace() in model/tree.ts decides what fits.
 * Connected files: studio/Canvas.tsx, studio/Layers.tsx and studio/Palette.tsx (start drags and
 *       accept drops), App.tsx (adds widgets with placeFor).
 * Imports:
 *   - canPlace, pathTo: nesting rules and the way to a widget
 *   - WidgetNode: type of a widget in the tree
 */
import { canPlace, pathTo } from '../model/tree.ts';
import type { WidgetNode } from '../model/types.ts';

/** A place in the page: position `index` among the widgets inside `parentId`. */
export interface Place {
  parentId: string;
  index: number;
}

/** An area on the screen, in pixels. */
interface Area {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** A place on the canvas, with the mark that shows it: a line between widgets or a filled box. */
export interface Spot extends Place {
  area: Area;
  inside: boolean;
}

/** The widget being dragged. A new one comes from the palette and is not on the page yet. */
export interface Drag {
  node: WidgetNode;
  isNew: boolean;
}

// Browsers hide the dragged data until the drop, so it is remembered here.
let current: Drag | null = null;

/** What is being dragged now, or null. */
export function currentDrag(): Drag | null {
  return current;
}

/** Starts a drag. A small label follows the pointer instead of a picture of the whole widget. */
export function startDrag(event: DragEvent, drag: Drag, label: string): void {
  const data = event.dataTransfer;
  const page = (event.target as Node).ownerDocument;
  if (!data || !page) return;
  current = drag;
  data.effectAllowed = drag.isNew ? 'copy' : 'move';
  // Firefox only starts a drag that carries some data.
  data.setData('text/plain', label);

  // The browser takes a picture of this element; after that it is not needed any more.
  const chip = page.createElement('div');
  chip.textContent = label;
  Object.assign(chip.style, {
    position: 'fixed',
    top: '-100px',
    left: '0',
    padding: '7px 12px',
    font: '600 13px/1.2 system-ui, sans-serif',
    color: '#ffffff',
    background: '#16181d',
    borderRadius: '7px',
  });
  page.body.append(chip);
  data.setDragImage(chip, -12, 8);
  setTimeout(() => chip.remove());
}

/** Forgets the drag, after a drop or when it was cancelled. */
export function endDrag(): void {
  current = null;
}

/** Whether a container shows its widgets next to each other. */
function isRow(container: WidgetNode, first: Element): boolean {
  // Pages and sections use a grid for their margins, but their content runs downwards.
  if (container.type === 'page' || container.type === 'section') return false;
  const { display, flexDirection, gridTemplateColumns } = getComputedStyle(first.parentElement!);
  if (display.endsWith('grid')) return gridTemplateColumns.split(' ').length > 1;
  return display.endsWith('flex') && flexDirection.startsWith('row');
}

/** The elements of a container's widgets that show on the canvas, with their positions. */
function visibleChildren(container: WidgetNode, page: Document) {
  return container.children.flatMap((child, index) => {
    const element = page.querySelector(`[data-node-id="${child.id}"]`);
    const area = element?.getBoundingClientRect();
    // Closed tabs and hidden widgets have no size.
    return element && area && (area.width || area.height) ? [{ index, element, area }] : [];
  });
}

/** The spot inside one container that is closest to the pointer. */
function spotIn(container: WidgetNode, page: Document, x: number, y: number): Spot | null {
  const children = visibleChildren(container, page);
  if (children.length === 0) {
    const element = page.querySelector(`[data-node-id="${container.id}"]`);
    if (!element) return null;
    return { parentId: container.id, index: container.children.length, area: element.getBoundingClientRect(), inside: true };
  }
  /** How far the pointer is from a widget; 0 when it is over it. */
  const distance = ({ left, right, top, bottom }: DOMRect) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
  const nearest = children.reduce((best, child) => (distance(child.area) < distance(best.area) ? child : best));

  // The pointer's half of that widget decides between before and after it.
  const { left, top, width, height } = nearest.area;
  const row = isRow(container, nearest.element);
  const after = row ? x > left + width / 2 : y > top + height / 2;
  const line = row
    ? { left: left + (after ? width : 0) - 2, top, width: 4, height }
    : { left, top: top + (after ? height : 0) - 2, width, height: 4 };
  return { parentId: container.id, index: nearest.index + (after ? 1 : 0), area: line, inside: false };
}

/** Finds where a widget would land when it is dropped at a point on the canvas. */
export function spotAt(root: WidgetNode, node: WidgetNode, target: Element, x: number, y: number): Spot | null {
  const page = target.ownerDocument;
  const hovered = target.closest('[data-node-id]');
  const path = pathTo(root, hovered?.getAttribute('data-node-id') ?? root.id);
  // From the widget under the pointer outwards: the first one that takes the dragged widget wins.
  for (let level = path.length - 1; level >= 0; level--) {
    const container = path[level];
    if (!canPlace(root, node, container.id)) continue;
    const parent = path[level - 1];
    const element = page.querySelector(`[data-node-id="${container.id}"]`);
    if (parent && element && canPlace(root, node, parent.id)) {
      // Close to the edge of a container means beside it, not inside it.
      const { left, top, width, height } = element.getBoundingClientRect();
      const [at, size] = isRow(parent, element) ? [x - left, width] : [y - top, height];
      const edge = Math.min(14, size / 4);
      if (at < edge || at > size - edge) continue;
    }
    return spotIn(container, page, x, y);
  }
  return null;
}

/** Finds the drop position on a row of the layers list. `part` runs from 0 (top) to 1 (bottom). */
export function placeOnRow(root: WidgetNode, node: WidgetNode, id: string, part: number): (Place & { where: 'before' | 'inside' | 'after' }) | null {
  const [parent, row] = pathTo(root, id).slice(-2);
  const inside = canPlace(root, node, id);
  // The page itself has no row above it, so everything dropped on it goes inside.
  if (!row) return inside ? { parentId: id, index: root.children.length, where: 'inside' } : null;
  const beside = canPlace(root, node, parent.id);
  // The outer quarters mean "beside"; the whole row does when nothing fits inside.
  if (inside && (!beside || (part > 0.25 && part < 0.75))) return { parentId: id, index: row.children.length, where: 'inside' };
  if (!beside) return null;
  const index = parent.children.indexOf(row);
  return part < 0.5 ? { parentId: parent.id, index, where: 'before' } : { parentId: parent.id, index: index + 1, where: 'after' };
}

/** Finds where a widget goes that was added by click or keyboard: next to the selected one. */
export function placeFor(root: WidgetNode, node: WidgetNode, selectedId: string | null): Place | null {
  const path = pathTo(root, selectedId ?? root.id);
  // A navbar belongs at the top, and a section after the section being worked on.
  if (node.type === 'navbar') return { parentId: root.id, index: 0 };
  if (node.type === 'section') {
    return { parentId: root.id, index: path[1] ? root.children.indexOf(path[1]) + 1 : root.children.length };
  }
  // Inside the selected widget if it fits, otherwise after it, otherwise further out.
  for (let level = path.length - 1; level >= 0; level--) {
    const container = path[level];
    if (!canPlace(root, node, container.id)) continue;
    const next = path[level + 1];
    return { parentId: container.id, index: next ? container.children.indexOf(next) + 1 : container.children.length };
  }
  return null;
}
