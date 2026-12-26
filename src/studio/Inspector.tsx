/*
 * What: the panel on the right, with everything about the selected widget.
 * Why:  one place to change content, look and behaviour, and to move the widget without a mouse.
 * How:  buttons for moving, copying and deleting; a warning when text is hard to read; three
 *       tabs. Without a selection it shows the settings of the page.
 * Connected files: App.tsx (uses it), studio/Fields.tsx (content and interactions),
 *       studio/StylePanel.tsx (styles), studio/contrast.ts (the warning).
 * Imports:
 *   - lucide icons: the buttons
 *   - useState, Dispatch: the open tab, and the type of dispatch
 *   - Fields: type of a set of fields
 *   - Action: changes to the project
 *   - tree functions: what is inside a widget, and where it can move
 *   - types: screen sizes, project, widgets
 *   - WIDGETS: names, icons and fields
 *   - FrameWindow: the window of the canvas
 *   - Unreadable: texts with too little contrast
 *   - FieldList, excerpt, StylePanel, IconButton, Tabs: parts of the panel
 */
import { ArrowDown, ArrowUp, Copy, CornerLeftUp, IndentDecrease, IndentIncrease, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type Dispatch } from 'react';
import type { Fields } from '../model/schema.ts';
import type { Action } from '../model/store.ts';
import { flatten, pathTo, stepTarget, type Direction } from '../model/tree.ts';
import type { Breakpoint, Project, WidgetNode } from '../model/types.ts';
import { WIDGETS } from '../widgets/index.ts';
import type { FrameWindow } from './Canvas.tsx';
import type { Unreadable } from './contrast.ts';
import { FieldList } from './Fields.tsx';
import { excerpt } from './Layers.tsx';
import { StylePanel } from './StylePanel.tsx';
import { IconButton, Tabs } from './ui.tsx';

const TABS = { content: 'Content', style: 'Style', interactions: 'Interactions' };

const MOVES = [
  { direction: 'up', icon: ArrowUp, label: 'Move up', keys: 'Alt+↑' },
  { direction: 'down', icon: ArrowDown, label: 'Move down', keys: 'Alt+↓' },
  { direction: 'out', icon: IndentDecrease, label: 'Move out of its container', keys: 'Alt+←' },
  { direction: 'in', icon: IndentIncrease, label: 'Move into a container', keys: 'Alt+→' },
] as const satisfies readonly { direction: Direction; icon: unknown; label: string; keys: string }[];

interface InspectorProps {
  project: Project;
  selectedId: string | null;
  device: Breakpoint;
  frame: FrameWindow | null;
  unreadable: ReadonlyMap<string, Unreadable>;
  dispatch: Dispatch<Action>;
}

/** Says that a text, or texts inside a container, are hard to read. */
function ContrastWarning({ node, unreadable, onSelect }: { node: WidgetNode; unreadable: InspectorProps['unreadable']; onSelect(id: string): void }) {
  const own = unreadable.get(node.id);
  const inside = flatten(node).filter((inner) => inner !== node && unreadable.has(inner.id));
  if (!own && inside.length === 0) return null;
  return (
    <div role="status" className="mx-4 mb-3 flex gap-2 rounded-md bg-sand px-3 py-2.5 text-xs leading-snug text-rust">
      <TriangleAlert size={15} className="mt-px flex-none" aria-hidden="true" />
      <div>
        {own && (
          <p>
            <strong className="font-semibold">Hard to read in this theme.</strong> {`The contrast is ${own.ratio.toFixed(1)}:1 and should be at least ${own.needed}:1. Change the text color or the background, or reset them to the theme.`}
          </p>
        )}
        {inside.length > 0 && (
          <button type="button" className="text-left underline underline-offset-2" onClick={() => onSelect(inside[0].id)}>
            {inside.length === 1 ? 'A widget inside is hard to read. Show it' : `${inside.length} widgets inside are hard to read. Show the first`}
          </button>
        )}
      </div>
    </div>
  );
}

export function Inspector({ project, selectedId, device, frame, unreadable, dispatch }: InspectorProps) {
  const [tab, setTab] = useState<keyof typeof TABS>('content');
  const { root } = project;
  const path = pathTo(root, selectedId ?? root.id);
  const node = path.at(-1)!;
  const parent = path.at(-2);
  const { icon: Icon, label, fields } = WIDGETS[node.type];

  /** The widget's fields that belong to one tab. */
  const fieldsOf = (interactions: boolean): Fields => Object.fromEntries(Object.entries(fields).filter(([, field]) => (field.tab === 'interactions') === interactions));
  const shown = fieldsOf(tab === 'interactions');

  return (
    <>
      <header className="flex-none px-4 pt-3.5 pb-3">
        <div className="flex items-center gap-2">
          <Icon size={18} strokeWidth={1.8} className="flex-none" aria-hidden="true" />
          <h2 className="flex-none text-[15px] leading-6 font-semibold">{label}</h2>
          <p className="min-w-0 truncate text-[13px] text-mid">{selectedId ? excerpt(node) : 'Nothing is selected'}</p>
        </div>
        {parent && (
          <div role="toolbar" aria-label={`Move, copy or delete this ${label.toLowerCase()}`} className="-mx-1.5 mt-1.5 flex items-center">
            <IconButton icon={CornerLeftUp} label={`Select the ${WIDGETS[parent.type].label.toLowerCase()} around it`} onClick={() => dispatch({ type: 'select', id: parent.id })} />
            <span className="mx-1 h-4 border-l border-line" />
            {MOVES.map(({ direction, icon, label: name, keys }) => (
              <IconButton key={direction} icon={icon} label={name} keys={keys} disabled={!stepTarget(root, node.id, direction)} onClick={() => dispatch({ type: 'step', id: node.id, direction })} />
            ))}
            <span className="mx-1 h-4 border-l border-line" />
            <IconButton icon={Copy} label="Duplicate" keys="Ctrl+D" onClick={() => dispatch({ type: 'duplicate', id: node.id })} />
            <IconButton icon={Trash2} label="Delete" keys="Delete" className="hover:bg-rose! hover:text-ruby" onClick={() => dispatch({ type: 'remove', id: node.id })} />
          </div>
        )}
      </header>
      <ContrastWarning node={node} unreadable={unreadable} onSelect={(id) => dispatch({ type: 'select', id })} />
      <Tabs label="Settings" tabs={TABS} value={tab} onChange={setTab}>
        {/* A new key per widget, so that nothing typed for one widget ends up in the next. */}
        <div key={node.id} className="p-4 pb-10">
          {tab === 'style' ? (
            <StylePanel project={project} node={node} device={device} frame={frame} dispatch={dispatch} />
          ) : Object.keys(shown).length > 0 ? (
            <FieldList
              fields={shown}
              values={node.props}
              root={root}
              self={node.id}
              onChange={(key, value) => dispatch({ type: 'setProps', id: node.id, props: { [key]: value }, at: Date.now() })}
            />
          ) : (
            <p className="text-[13px] text-mid">{`A ${label.toLowerCase()} has no ${tab === 'content' ? 'content of its own' : 'interactions'}.`}</p>
          )}
        </div>
      </Tabs>
    </>
  );
}
