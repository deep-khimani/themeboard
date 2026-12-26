/*
 * What: tests of the state store and the nesting rules.
 * Why:  undo, selection and nesting are where a builder silently loses or breaks work.
 * How:  runs actions through the reducer and looks at the resulting state.
 * Connected files: model/store.ts, model/tree.ts.
 * Imports:
 *   - vitest: test functions
 *   - store and tree functions under test
 */
import { describe, expect, it } from 'vitest';
import { emptyProject, GROUP_MS, HISTORY_LIMIT, reducer, startState, type Action, type StudioState } from './store.ts';
import { canPlace, copyNode, find, flatten, make, MAX_DEPTH, MAX_NODES, stepTarget } from './tree.ts';
import type { WidgetNode } from './types.ts';

/** Runs actions one after another. */
const run = (state: StudioState, ...actions: Action[]) => actions.reduce(reducer, state);
/** Starts with a page that holds these widgets. */
const pageWith = (...children: WidgetNode[]) => {
  const project = emptyProject();
  return startState({ ...project, root: { ...project.root, children } });
};
/** The ids of a widget's children, in order. */
const childIds = (state: StudioState, id: string) => find(state.project.root, id)!.children.map((child) => child.id);

describe('history', () => {
  const heading = make(['heading', { text: 'Heading' }]);
  /** Types a new heading text at a moment in time. */
  const type = (text: string, at: number): Action => ({ type: 'setProps', id: heading.id, props: { text }, at });
  const text = (state: StudioState) => find(state.project.root, heading.id)?.props.text;

  it('undoes and redoes', () => {
    const changed = run(pageWith(heading), type('A', 0));
    const undone = run(changed, { type: 'undo' });
    expect(text(undone)).toBe('Heading');
    expect(text(run(undone, { type: 'redo' }))).toBe('A');
  });

  it('counts a burst of typing as one step', () => {
    const state = run(pageWith(heading), type('A', 0), type('Ab', 300), type('Abc', 600));
    expect(state.past).toHaveLength(1);
    expect(text(run(state, { type: 'undo' }))).toBe('Heading');
  });

  it('starts a new step after a pause, and for a different property or widget', () => {
    expect(run(pageWith(heading), type('A', 0), type('Ab', GROUP_MS)).past).toHaveLength(2);
    const level: Action = { type: 'setProps', id: heading.id, props: { level: '1' }, at: 10 };
    expect(run(pageWith(heading), type('A', 0), level, type('Ab', 20)).past).toHaveLength(3);
  });

  it('counts a slider movement as one step', () => {
    const slide = (value: number, at: number): Action => ({ type: 'setStyle', id: heading.id, breakpoint: 'desktop', key: 'fontSize', value, at });
    const state = run(pageWith(heading), slide(20, 0), slide(24, 50), slide(40, 100));
    expect(state.past).toHaveLength(1);
    expect(find(state.project.root, heading.id)!.styles).toEqual({ desktop: { fontSize: 40 } });
  });

  it('keeps at most HISTORY_LIMIT steps', () => {
    let state = pageWith(heading);
    for (let step = 0; step < HISTORY_LIMIT + 25; step++) state = run(state, type(`${step}`, step * GROUP_MS * 2));
    expect(state.past).toHaveLength(HISTORY_LIMIT);
  });

  it('forgets redo after a new change', () => {
    const state = run(pageWith(heading), type('A', 0), { type: 'undo' }, type('B', 5000));
    expect(state.future).toEqual([]);
  });

  it('makes no step when nothing changed', () => {
    const state = run(pageWith(heading), { type: 'setTheme', theme: 'minimalism', at: 0 }, { type: 'resetStyles', id: heading.id }, { type: 'remove', id: 'gone' });
    expect(state.past).toHaveLength(0);
  });
});

describe('selection', () => {
  const heading = make(['heading']);
  const stack = { ...make(['stack']), children: [heading] };
  const selected = run(pageWith(stack), { type: 'select', id: heading.id });

  it('clears when the widget or something around it is deleted', () => {
    expect(run(selected, { type: 'remove', id: heading.id }).selectedId).toBeNull();
    expect(run(selected, { type: 'remove', id: stack.id }).selectedId).toBeNull();
  });

  it('clears when undo or redo takes the widget away', () => {
    const added = run(pageWith(), { type: 'insert', node: heading, parentId: 'page', index: 0 });
    expect(added.selectedId).toBe(heading.id);
    expect(run(added, { type: 'undo' }).selectedId).toBeNull();
    const removedAgain = run(added, { type: 'remove', id: heading.id }, { type: 'undo' }, { type: 'select', id: heading.id }, { type: 'redo' });
    expect(removedAgain.selectedId).toBeNull();
  });

  it('opens the tabs around the selected widget', () => {
    const tabs = make(['tabs']);
    const [, hidden] = tabs.children;
    const inside = hidden.children[0];
    expect(run(pageWith(tabs), { type: 'select', id: inside.id }).openTabs).toEqual({ [tabs.id]: hidden.id });
    // A widget outside the tabs leaves them as they are.
    expect(run(pageWith(tabs, heading), { type: 'select', id: heading.id }).openTabs).toEqual({});
  });

  it('clears when another project is opened, which can be undone', () => {
    const opened = run(selected, { type: 'load', project: emptyProject() });
    expect(opened.selectedId).toBeNull();
    expect(run(opened, { type: 'undo' }).project).toBe(selected.project);
  });
});

describe('style overrides', () => {
  const heading = make(['heading']);
  const set = (key: string, value: string | undefined): Action => ({ type: 'setStyle', id: heading.id, breakpoint: 'desktop', key, value, at: 0 });

  it('survive a theme switch and can be reset one by one or all at once', () => {
    const state = run(pageWith(heading), set('color', '#ff0000'), set('background', '#00ff00'), { type: 'setTheme', theme: 'dark-mode', at: 0 });
    const styles = (from: StudioState) => find(from.project.root, heading.id)!.styles;
    expect(styles(state)).toEqual({ desktop: { color: '#ff0000', background: '#00ff00' } });
    expect(styles(run(state, set('color', undefined)))).toEqual({ desktop: { background: '#00ff00' } });
    expect(styles(run(state, { type: 'resetStyles', id: heading.id }))).toEqual({});
    expect(styles(run(state, set('color', undefined), set('background', undefined)))).toEqual({});
  });
});

describe('nesting', () => {
  const inner = make(['stack']);
  const middle = { ...make(['stack']), children: [inner] };
  const outer = { ...make(['stack']), children: [middle] };
  const state = pageWith(outer);

  it('never puts a widget into itself or into something inside it', () => {
    const { root } = state.project;
    expect(canPlace(root, outer, outer.id)).toBe(false);
    expect(canPlace(root, outer, inner.id)).toBe(false);
    expect(run(state, { type: 'move', id: outer.id, parentId: inner.id, index: 0 }).project).toBe(state.project);
    // The other way round is fine.
    expect(childIds(run(state, { type: 'move', id: inner.id, parentId: 'page', index: 0 }), 'page')).toEqual([inner.id, outer.id]);
  });

  it('respects what each widget accepts', () => {
    const tabs = make(['tabs']);
    const heading = make(['heading']);
    const { root } = pageWith(tabs, heading).project;
    expect(canPlace(root, heading, tabs.id)).toBe(false);
    expect(canPlace(root, heading, tabs.children[0].id)).toBe(true);
    expect(canPlace(root, tabs.children[0], 'page')).toBe(false);
    expect(canPlace(root, tabs, heading.id)).toBe(false);
  });

  it('allows no form inside a form, however deep', () => {
    const wrapped = { ...make(['stack']), children: [make(['form'])] };
    const form = { ...make(['form']), children: [inner] };
    const { root } = pageWith(form, wrapped).project;
    expect(canPlace(root, wrapped, inner.id)).toBe(false);
  });

  it('stops at the depth and size limits', () => {
    let deep = make(['stack']);
    for (let level = 3; level < MAX_DEPTH; level++) deep = { ...make(['stack']), children: [deep] };
    // The page and `deep` use all but one level, so one more widget fits and two do not.
    const { root } = pageWith(deep).project;
    const bottom = flatten(root).at(-1)!;
    expect(canPlace(root, make(['heading']), bottom.id)).toBe(true);
    expect(canPlace(root, { ...make(['stack']), children: [make(['heading'])] }, bottom.id)).toBe(false);

    const full = pageWith(...Array.from({ length: MAX_NODES - 1 }, () => make(['heading'])));
    expect(run(full, { type: 'insert', node: make(['heading']), parentId: 'page', index: 0 })).toBe(full);
  });
});

describe('moving', () => {
  const [a, b, c] = [make(['heading']), make(['stack']), make(['button'])];
  const state = pageWith(a, b, c);
  const step = (from: StudioState, id: string, ...directions: ('up' | 'down' | 'in' | 'out')[]) =>
    run(from, ...directions.map((direction): Action => ({ type: 'step', id, direction })));

  it('reorders within one parent', () => {
    expect(childIds(run(state, { type: 'move', id: a.id, parentId: 'page', index: 3 }), 'page')).toEqual([b.id, c.id, a.id]);
    expect(childIds(run(state, { type: 'move', id: c.id, parentId: 'page', index: 0 }), 'page')).toEqual([c.id, a.id, b.id]);
    // Dropping a widget where it already is changes nothing.
    expect(run(state, { type: 'move', id: b.id, parentId: 'page', index: 2 }).project).toBe(state.project);
  });

  it('works with the keyboard in all four directions', () => {
    expect(childIds(step(state, a.id, 'down'), 'page')).toEqual([b.id, a.id, c.id]);
    expect(childIds(step(state, c.id, 'up'), 'page')).toEqual([a.id, c.id, b.id]);
    expect(childIds(step(state, c.id, 'in'), b.id)).toEqual([c.id]);
    expect(childIds(step(state, c.id, 'in', 'out'), 'page')).toEqual([a.id, b.id, c.id]);
    expect(stepTarget(state.project.root, a.id, 'up')).toBeNull();
    expect(stepTarget(state.project.root, 'page', 'down')).toBeNull();
  });

  it('reaches every container by pressing "in" again and again', () => {
    const tabs = make(['tabs']);
    let current = pageWith(b, tabs, a);
    const reached = new Set<string>();
    for (let press = 0; press < 8; press++) {
      current = step(current, a.id, 'in');
      reached.add(flatten(current.project.root).find((node) => node.children.some((child) => child.id === a.id))!.id);
    }
    expect(reached).toEqual(new Set(['page', b.id, ...tabs.children.map((tab) => tab.id)]));
  });
});

describe('copying', () => {
  it('changes only links to widgets, not a value that happens to look like an id', () => {
    // Written by hand, a project file can use ids such as "header".
    const section = { ...make(['section', { as: 'header' }]), id: 'header' };
    expect(copyNode(section).props.as).toBe('header');
  });

  it('gives new ids, points buttons at the copy and drops section names', () => {
    const target = make(['stack', { anchor: 'prices' }]);
    const button = make(['button', { target: target.id }]);
    const original = { ...make(['stack']), children: [target, button] };
    const copy = copyNode(original);
    const [newTarget, newButton] = copy.children;
    expect(newTarget.id).not.toBe(target.id);
    expect(newButton.props.target).toBe(newTarget.id);
    expect(newTarget.props.anchor).toBe('');
    const state = run(pageWith(original), { type: 'duplicate', id: original.id });
    expect(state.project.root.children).toHaveLength(2);
    expect(state.selectedId).toBe(state.project.root.children[1].id);
  });
});
