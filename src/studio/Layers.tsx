/*
 * What: the "Layers" panel, the page as a list of nested widgets.
 * Why:  it shows the structure, reaches widgets that are small or hidden, and is the way to
 *       work on the page with the keyboard.
 * How:  one row per widget, indented by level, with the roles of a tree. Arrow keys walk through
 *       it; Alt with an arrow key moves the widget (App.tsx handles that everywhere). Rows can be
 *       dragged, and take widgets from the canvas and the palette.
 * Connected files: App.tsx (uses it, handles shortcuts), studio/dnd.ts (drops), model/tree.ts.
 * Imports:
 *   - lucide icons: open/closed arrow, hidden widget, warning
 *   - React hooks and types: closed rows, drop mark, focus
 *   - Action: changes to the project
 *   - HIDE: the "not on this screen size" style
 *   - pathTo: the widgets around a widget
 *   - Breakpoint, WidgetNode: screen sizes and widgets
 *   - WIDGETS: names and icons
 *   - Unreadable: texts with too little contrast
 *   - drag functions: start, follow and finish a drag
 */
import { ChevronRight, EyeOff, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState, type Dispatch, type DragEvent, type KeyboardEvent } from 'react';
import type { Action } from '../model/store.ts';
import { HIDE } from '../model/styles.ts';
import { pathTo } from '../model/tree.ts';
import type { Breakpoint, WidgetNode } from '../model/types.ts';
import { WIDGETS } from '../widgets/index.ts';
import type { Unreadable } from './contrast.ts';
import { currentDrag, endDrag, placeOnRow, startDrag } from './dnd.ts';

/** A few words from a widget's content, to tell two of the same kind apart. */
export function excerpt({ props }: WidgetNode): string {
  const text = props.text ?? props.label ?? props.title ?? props.brand ?? props.name ?? props.caption ?? '';
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
}

interface LayersProps {
  root: WidgetNode;
  selectedId: string | null;
  device: Breakpoint;
  unreadable: ReadonlyMap<string, Unreadable>;
  dispatch: Dispatch<Action>;
}

export function Layers({ root, selectedId, device, unreadable, dispatch }: LayersProps) {
  // Rows whose content is folded away.
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [drop, setDrop] = useState<{ id: string; where: string } | null>(null);
  const tree = useRef<HTMLDivElement>(null);
  // Set when a key was used here, so that the focus follows the change it causes.
  const refocus = useRef(false);

  // A widget selected elsewhere has to be visible here, so the rows around it open.
  const [shown, setShown] = useState(selectedId);
  if (selectedId !== shown) {
    setShown(selectedId);
    const around = selectedId ? pathTo(root, selectedId).slice(0, -1) : [];
    if (around.some((node) => closed.has(node.id))) setClosed(new Set([...closed].filter((id) => !around.some((node) => node.id === id))));
  }

  // The visible rows from top to bottom.
  const rows: { node: WidgetNode; level: number; parent?: WidgetNode }[] = [];
  const collect = (node: WidgetNode, level: number, parent?: WidgetNode) => {
    rows.push({ node, level, parent });
    if (!closed.has(node.id)) for (const child of node.children) collect(child, level + 1, node);
  };
  collect(root, 1);
  // One row is the tab stop: the selected one, or the first.
  const current = Math.max(0, rows.findIndex(({ node }) => node.id === selectedId));

  useEffect(() => {
    const row = tree.current?.querySelector<HTMLElement>('[tabindex="0"]');
    if (refocus.current) row?.focus();
    refocus.current = false;
    if (selectedId) row?.scrollIntoView({ block: 'nearest' });
  }, [root, selectedId, closed]);

  /** Folds a row's content away, or shows it again. */
  const toggle = (id: string) => {
    const next = new Set(closed);
    if (!next.delete(id)) next.add(id);
    setClosed(next);
  };

  /** Walks through the list with the keyboard. */
  const onKeyDown = (event: KeyboardEvent) => {
    refocus.current = true;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { node, parent } = rows[current];
    const open = node.children.length > 0 && !closed.has(node.id);
    const select = (target?: WidgetNode) => target && dispatch({ type: 'select', id: target.id });
    const moves: Record<string, () => void> = {
      ArrowDown: () => select(rows[current + 1]?.node),
      ArrowUp: () => select(rows[current - 1]?.node),
      // Right opens a row, or goes to its first widget. Left does the opposite.
      ArrowRight: () => (open ? select(node.children[0]) : node.children.length > 0 && toggle(node.id)),
      ArrowLeft: () => (open ? toggle(node.id) : select(parent)),
      Home: () => select(rows[0].node),
      End: () => select(rows.at(-1)?.node),
      Enter: () => select(node),
      ' ': () => select(node),
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    moves[event.key]();
  };

  /** The drop position on a row, from the height of the pointer. */
  const placeAt = (event: DragEvent<HTMLElement>, id: string) => {
    const { top, height } = event.currentTarget.getBoundingClientRect();
    const drag = currentDrag();
    return drag && placeOnRow(root, drag.node, id, (event.clientY - top) / height);
  };

  return (
    <div
      ref={tree}
      role="tree"
      aria-label="Widgets on this page"
      tabIndex={-1}
      className="p-2 text-[13px] outline-none"
      onKeyDown={onKeyDown}
      // By now the change has been drawn. Later changes come from elsewhere and keep their focus.
      onKeyUp={() => {
        refocus.current = false;
      }}
      onDragLeave={() => setDrop(null)}
    >
      {rows.map(({ node, level }, at) => {
        const { icon: Icon, label } = WIDGETS[node.type];
        const selected = node.id === selectedId;
        const text = excerpt(node);
        const mark = drop?.id === node.id ? drop.where : '';
        return (
          // Keys are handled once for the whole tree, above.
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
          <div
            key={node.id}
            role="treeitem"
            aria-level={level}
            aria-selected={selected}
            aria-expanded={node.children.length ? !closed.has(node.id) : undefined}
            tabIndex={at === current ? 0 : -1}
            draggable={node.type !== 'page'}
            onClick={() => dispatch({ type: 'select', id: node.id })}
            onDragStart={(event) => startDrag(event.nativeEvent, { node, isNew: false }, label)}
            onDragEnd={() => {
              endDrag();
              setDrop(null);
            }}
            onDragOver={(event) => {
              const place = placeAt(event, node.id);
              setDrop(place && { id: node.id, where: place.where });
              if (place) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              const drag = currentDrag();
              const place = placeAt(event, node.id);
              setDrop(null);
              endDrag();
              if (!drag || !place) return;
              const { parentId, index } = place;
              dispatch(drag.isNew ? { type: 'insert', node: drag.node, parentId, index } : { type: 'move', id: drag.node.id, parentId, index });
            }}
            style={{ paddingLeft: (level - 1) * 14 }}
            // A blue line or box shows where a dragged widget will land.
            className={`relative flex h-8 items-center gap-1.5 rounded-md pr-2 focus-visible:outline-offset-[-2px] ${selected ? 'bg-sky text-cobalt' : 'hover:bg-wash'} ${
              mark === 'inside' ? 'outline-2 -outline-offset-2 outline-cobalt outline-dashed' : ''
            } ${mark === 'before' ? 'shadow-[0_-2px_0_var(--color-cobalt)]' : ''} ${mark === 'after' ? 'shadow-[0_2px_0_var(--color-cobalt)]' : ''}`}
          >
            <button
              type="button"
              // The arrow keys do the same, so this is only for the mouse.
              tabIndex={-1}
              aria-hidden="true"
              className={`grid h-full w-5 flex-none place-items-center text-mid ${node.children.length ? '' : 'invisible'}`}
              onClick={(event) => {
                event.stopPropagation();
                toggle(node.id);
              }}
            >
              <ChevronRight size={14} className={closed.has(node.id) ? '' : 'rotate-90'} />
            </button>
            <Icon size={15} strokeWidth={1.8} className="flex-none" aria-hidden="true" />
            <span className="flex-none font-medium">{label}</span>
            <span className={`min-w-0 flex-1 truncate ${selected ? '' : 'text-mid'}`}>{text}</span>
            {unreadable.has(node.id) && <TriangleAlert size={14} className="flex-none text-rust" role="img" aria-label="Hard to read" />}
            {(node.props.startHidden || node.styles[device]?.[HIDE]) && <EyeOff size={14} className="flex-none text-mid" role="img" aria-label="Hidden" />}
          </div>
        );
      })}
    </div>
  );
}
