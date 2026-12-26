/*
 * What: tests of where dropped and added widgets land.
 * Why:  a widget that lands somewhere unexpected feels like lost work.
 * How:  builds small pages and asks for places. The part that measures the canvas needs a real
 *       browser and is not tested here.
 * Connected files: studio/dnd.ts.
 * Imports:
 *   - vitest: test functions
 *   - make, WidgetNode: build widgets
 *   - placeFor, placeOnRow: the functions under test
 */
import { describe, expect, it } from 'vitest';
import { make } from '../model/tree.ts';
import type { WidgetNode } from '../model/types.ts';
import { placeFor, placeOnRow } from './dnd.ts';

const heading = make(['heading']);
const card = { ...make(['card']), children: [make(['text'])] };
const tabs = make(['tabs']);
const first = { ...make(['section']), children: [heading, card, tabs] };
const second = make(['section']);
const root: WidgetNode = { ...make(['page']), children: [first, second] };
const button = make(['button']);

describe('adding a widget', () => {
  it('goes into the selected container, or after the selected widget', () => {
    expect(placeFor(root, button, card.id)).toEqual({ parentId: card.id, index: 1 });
    expect(placeFor(root, button, heading.id)).toEqual({ parentId: first.id, index: 1 });
    // Tabs only take tabs, so the button goes after them.
    expect(placeFor(root, button, tabs.id)).toEqual({ parentId: first.id, index: 3 });
  });

  it('goes to the end of the page when nothing is selected', () => {
    expect(placeFor(root, button, null)).toEqual({ parentId: 'page', index: 2 });
  });

  it('puts a navbar at the top and a section after the current one', () => {
    expect(placeFor(root, make(['navbar']), heading.id)).toEqual({ parentId: 'page', index: 0 });
    expect(placeFor(root, make(['section']), heading.id)).toEqual({ parentId: 'page', index: 1 });
    expect(placeFor(root, make(['section']), null)).toEqual({ parentId: 'page', index: 2 });
  });

  it('leaves a form for a second form', () => {
    const form = { ...make(['form']), children: [button] };
    expect(placeFor({ ...root, children: [form] }, make(['form']), button.id)).toEqual({ parentId: 'page', index: 1 });
  });
});

describe('dropping on a row of the layers list', () => {
  it('goes before, inside or after a container, depending on the height', () => {
    expect(placeOnRow(root, button, card.id, 0.1)).toEqual({ parentId: first.id, index: 1, where: 'before' });
    expect(placeOnRow(root, button, card.id, 0.5)).toEqual({ parentId: card.id, index: 1, where: 'inside' });
    expect(placeOnRow(root, button, card.id, 0.9)).toEqual({ parentId: first.id, index: 2, where: 'after' });
  });

  it('goes beside a widget that holds nothing', () => {
    expect(placeOnRow(root, button, heading.id, 0.4)).toEqual({ parentId: first.id, index: 0, where: 'before' });
    expect(placeOnRow(root, button, heading.id, 0.6)).toEqual({ parentId: first.id, index: 1, where: 'after' });
  });

  it('refuses a widget inside itself, and places that do not take it', () => {
    expect(placeOnRow(root, first, card.id, 0.5)).toBeNull();
    // Its own row still offers the places beside it.
    expect(placeOnRow(root, card, card.id, 0.5)).toEqual({ parentId: first.id, index: 2, where: 'after' });
    expect(placeOnRow(root, tabs.children[0], heading.id, 0.5)).toBeNull();
  });

  it('puts everything dropped on the page row at the end of the page', () => {
    expect(placeOnRow(root, button, 'page', 0)).toEqual({ parentId: 'page', index: 2, where: 'inside' });
  });
});
