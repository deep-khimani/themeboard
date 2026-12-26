/*
 * What: the studio's state (project, selection, history) and every change to it.
 * Why:  one place decides what counts as an undo step and keeps the selection valid.
 * How:  a reducer: (state, action) → new state. Quick changes to the same thing share one undo
 *       step. After every action the selection is dropped if its widget is gone, and the tab
 *       around the selected widget is opened.
 * Connected files: App.tsx (runs the reducer), studio/*.tsx (send actions), model/tree.ts
 *       (does the tree work).
 * Imports:
 *   - tree functions: find, change, move and copy widgets
 *   - types: the project tree
 */
import { canPlace, copyNode, flatten, insertNode, make, MAX_NODES, moveNode, pathTo, removeNode, stepTarget, updateNode, type Direction } from './tree.ts';
import { PROJECT_VERSION, type Breakpoint, type Project, type Props, type StyleValue, type WidgetNode } from './types.ts';

/** How many undo steps are kept. */
export const HISTORY_LIMIT = 100;
/** Changes to the same thing within this many milliseconds become one undo step. */
export const GROUP_MS = 1000;

export interface StudioState {
  project: Project;
  past: Project[];
  future: Project[];
  selectedId: string | null;
  /** Tabs widget id → the tab that shows on the canvas. Without an entry, the first one does. */
  openTabs: Readonly<Record<string, string>>;
  /** What the last change touched, and when, to recognise a burst of typing or sliding. */
  lastChange: { key: string; at: number } | null;
}

export type Action =
  | { type: 'select'; id: string | null }
  | { type: 'insert'; node: WidgetNode; parentId: string; index: number }
  | { type: 'move'; id: string; parentId: string; index: number }
  | { type: 'step'; id: string; direction: Direction }
  | { type: 'remove'; id: string }
  | { type: 'duplicate'; id: string }
  | { type: 'setProps'; id: string; props: Props; at: number }
  | { type: 'setStyle'; id: string; breakpoint: Breakpoint; key: string; value: StyleValue | undefined; at: number }
  | { type: 'resetStyles'; id: string }
  | { type: 'setTheme'; theme: string; at: number }
  | { type: 'rename'; name: string; at: number }
  | { type: 'load'; project: Project }
  | { type: 'undo' }
  | { type: 'redo' };

/** An empty page in the first theme. */
export function emptyProject(): Project {
  return { version: PROJECT_VERSION, name: 'Untitled page', theme: 'minimalism', root: make(['page']) };
}

/** The state the studio starts with. */
export function startState(project: Project): StudioState {
  return { project, past: [], future: [], selectedId: null, openTabs: {}, lastChange: null };
}

/** Makes a changed project current and remembers the old one for undo. */
function commit(state: StudioState, project: Project, key?: string, at = 0): StudioState {
  if (project === state.project) return state;
  // Part of the same burst: the undo step from its first change already covers this one.
  const last = state.lastChange;
  const sameBurst = key !== undefined && last?.key === key && at - last.at < GROUP_MS;
  return {
    ...state,
    project,
    past: sameBurst ? state.past : [...state.past, state.project].slice(-HISTORY_LIMIT),
    future: [],
    lastChange: key === undefined ? null : { key, at },
  };
}

/** Swaps in a new widget tree. The same tree means nothing happened. */
function commitRoot(state: StudioState, root: WidgetNode, key?: string, at?: number): StudioState {
  return root === state.project.root ? state : commit(state, { ...state.project, root }, key, at);
}

/** Sets or removes one style. Empty screen sizes are dropped, so "no overrides" stays {}. */
function withStyle(node: WidgetNode, breakpoint: Breakpoint, key: string, value: StyleValue | undefined): WidgetNode {
  const { [key]: _old, ...others } = node.styles[breakpoint] ?? {};
  const styles = value === undefined ? others : { ...others, [key]: value };
  const { [breakpoint]: _all, ...sizes } = node.styles;
  return { ...node, styles: Object.keys(styles).length ? { ...sizes, [breakpoint]: styles } : sizes };
}

/** Works out the next state, before the selection check. */
function change(state: StudioState, action: Action): StudioState {
  const { project, past, future } = state;
  const { root } = project;
  switch (action.type) {
    case 'select':
      return { ...state, selectedId: action.id };
    case 'insert': {
      const fits = canPlace(root, action.node, action.parentId) && flatten(root).length + flatten(action.node).length <= MAX_NODES;
      if (!fits) return state;
      return { ...commitRoot(state, insertNode(root, action.parentId, action.index, action.node)), selectedId: action.node.id };
    }
    case 'move':
      return { ...commitRoot(state, moveNode(root, action.id, action.parentId, action.index)), selectedId: action.id };
    case 'step': {
      const target = stepTarget(root, action.id, action.direction);
      return target ? commitRoot(state, moveNode(root, action.id, target.parentId, target.index)) : state;
    }
    case 'remove':
      return commitRoot(state, removeNode(root, action.id));
    case 'duplicate': {
      const [parent, node] = pathTo(root, action.id).slice(-2);
      if (!node) return state;
      return change(state, { type: 'insert', node: copyNode(node), parentId: parent.id, index: parent.children.indexOf(node) + 1 });
    }
    case 'setProps': {
      const key = `props:${action.id}:${Object.keys(action.props).join()}`;
      return commitRoot(state, updateNode(root, action.id, (node) => ({ ...node, props: { ...node.props, ...action.props } })), key, action.at);
    }
    case 'setStyle': {
      const key = `style:${action.id}:${action.breakpoint}:${action.key}`;
      return commitRoot(state, updateNode(root, action.id, (node) => withStyle(node, action.breakpoint, action.key, action.value)), key, action.at);
    }
    case 'resetStyles':
      return commitRoot(state, updateNode(root, action.id, (node) => (Object.keys(node.styles).length ? { ...node, styles: {} } : node)));
    case 'setTheme':
      return action.theme === project.theme ? state : commit(state, { ...project, theme: action.theme }, 'theme', action.at);
    case 'rename':
      return commit(state, { ...project, name: action.name }, 'name', action.at);
    case 'load':
      // Opening a file is an undo step too. App.tsx asks first, because a reload ends the history.
      return { ...commit(state, action.project), selectedId: null };
    case 'undo': {
      const previous = past.at(-1);
      if (!previous) return state;
      return { ...state, project: previous, past: past.slice(0, -1), future: [project, ...future], lastChange: null };
    }
    case 'redo': {
      const [next, ...rest] = future;
      if (!next) return state;
      return { ...state, project: next, past: [...past, project], future: rest, lastChange: null };
    }
  }
}

/** The reducer: applies an action, then makes sure that the selection exists and can be seen. */
export function reducer(state: StudioState, action: Action): StudioState {
  const next = change(state, action);
  if (next.selectedId === null) return next;
  const path = pathTo(next.project.root, next.selectedId);
  if (path.length === 0) return { ...next, selectedId: null };
  // [Tabs widget, open tab] for every tab on the way that does not show yet.
  const opened = path.flatMap((node, at) => (node.type === 'tab' && next.openTabs[path[at - 1].id] !== node.id ? [[path[at - 1].id, node.id]] : []));
  return opened.length ? { ...next, openTabs: { ...next.openTabs, ...Object.fromEntries(opened) } } : next;
}
