/*
 * What: tests of all widgets at once.
 * Why:  a widget that crashes, repeats an element id or loses its label breaks real pages.
 * How:  renders a page that holds two of every widget and inspects the HTML text.
 * Connected files: widgets/index.ts, widgets/render.tsx, runtime/page.js.
 * Imports:
 *   - renderToStaticMarkup: React's own way to turn elements into HTML text
 *   - vitest: test functions
 *   - make and types: build widgets
 *   - pageScript: the text of the page script
 *   - WIDGETS, describePage, renderPage: the code under test
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { canvasCss } from '../export/css.ts';
import { make } from '../model/tree.ts';
import { WIDGET_TYPES, type WidgetNode } from '../model/types.ts';
import { BEHAVIORS } from '../runtime/behaviors.ts';
import pageScript from '../runtime/page.js?raw';
import { CATEGORIES } from './define.ts';
import { WIDGETS } from './index.ts';
import { describePage, renderPage } from './render.tsx';

/** Every widget that can be added from the palette. */
const addable = WIDGET_TYPES.filter((type) => WIDGETS[type].category);
/** Renders a page with these widgets as HTML text. */
const html = (children: WidgetNode[], editing = false) =>
  renderToStaticMarkup(renderPage(describePage({ ...make(['page']), children }), { theme: 'minimalism', editing }));
/** All values of an attribute in HTML text. */
const values = (text: string, name: string) => [...text.matchAll(new RegExp(` ${name}="([^"]*)"`, 'g'))].map((match) => match[1]);

const everything = html(addable.flatMap((type) => [make([type]), make([type])]));

describe('widget library', () => {
  it('covers every category', () => {
    expect(new Set(addable.map((type) => WIDGETS[type].category))).toEqual(new Set(CATEGORIES));
    expect(addable).toHaveLength(49);
  });

  it.each(addable)('%s renders on the canvas and on the page', (type) => {
    const node = make([type]);
    expect(html([node])).not.toContain('data-node-id');
    // While editing, the outer element carries the id, so the studio can find the widget.
    expect(values(html([node], true), 'data-node-id')).toContain(node.id);
  });

  it('uses every element id once, and every reference finds its element', () => {
    const ids = values(everything, 'id');
    expect(new Set(ids).size).toBe(ids.length);
    for (const name of ['for', 'aria-controls', 'aria-labelledby', 'aria-describedby']) {
      for (const id of values(everything, name)) expect(ids).toContain(id);
    }
  });

  it('labels every input', () => {
    const labelled = new Set(values(everything, 'for'));
    for (const [tag] of everything.matchAll(/<(input|select|textarea)[^>]*>/g)) {
      const inside = /class="ui-check-input/.test(tag);
      expect(inside || labelled.has(values(tag, 'id')[0]), tag).toBe(true);
    }
  });

  it('puts single radio buttons in one group and every radio group in its own', () => {
    expect(new Set(values(html([make(['radio']), make(['radio'])]), 'name'))).toEqual(new Set(['choice']));
    expect(new Set(values(html([make(['radioGroup']), make(['radioGroup'])]), 'name')).size).toBe(2);
    const named = make(['radioGroup', { name: 'plan' }]);
    expect(new Set(values(html([named, make(['radio', { name: 'plan' }])]), 'name'))).toEqual(new Set(['plan']));
  });

  it('never offers to hide a dialog, which would open unseen and block the page', () => {
    expect(WIDGETS.dialog.fields).not.toHaveProperty('startHidden');
    expect(WIDGETS.card.fields).toHaveProperty('startHidden');
  });

  it('sends the content of uploaded files, not only their names', () => {
    expect(values(html([make(['form', { sendTo: 'https://example.com/' }, [['file']]])]), 'encType')).toEqual(['multipart/form-data']);
  });

  it.each([
    // [smallest, largest, step, starting value, the value the browser makes of it]
    [0, 10, 3, 4, '3'],
    [0, 100, 7, 40, '42'],
    [0, 100, 7, 100, '98'],
    [-5, 5, 2, 0, '1'],
    [1, 2, 0.25, 1.4, '1.5'],
    [0, 0.3, 0.1, 0.3, '0.3'],
    [10, 0, 1, 5, '10'],
  ])('a slider from %d to %d in steps of %d that starts at %d shows its real value', (min, max, step, value, real) => {
    const text = html([make(['slider', { min, max, step, value }])]);
    expect(/<output[^>]*>([^<]*)</.exec(text)![1]).toBe(real);
    expect(values(text, 'value')).toEqual([real]);
  });

  it('gives section names to elements once, and never to generated names', () => {
    const page = describePage({ ...make(['page']), children: [make(['heading', { anchor: 'Our prices!' }]), make(['text', { anchor: 'Our-prices' }]), make(['text', { anchor: 'heading-1' }])] });
    expect([...page.ids.values()]).toEqual(['Our-prices', 'heading-1']);
    expect(page.names.get(page.nodes[1].id)).toBe('heading-2');
  });

  it('shows the first tab, or the last one used while editing', () => {
    const tabs = make(['tabs']);
    const page = describePage({ ...make(['page']), children: [tabs] });
    const selected = (openTabs = {}) => values(renderToStaticMarkup(renderPage(page, { theme: 'minimalism', editing: true, openTabs })), 'aria-selected');
    expect(selected()).toEqual(['true', 'false']);
    expect(selected({ [tabs.id]: tabs.children[1].id })).toEqual(['false', 'true']);
    // A tab that was deleted meanwhile is not a problem.
    expect(selected({ [tabs.id]: 'gone' })).toEqual(['true', 'false']);
  });

  it('has a script region for every behaviour', () => {
    for (const name of BEHAVIORS) {
      expect(pageScript).toContain(`// #region ${name}\n`.replace('\n', pageScript.includes('\r\n') ? '\r\n' : '\n'));
      expect(pageScript).toContain(`// #endregion ${name}`);
    }
  });

  it('has CSS with balanced braces that cannot end a <style> element', () => {
    const css = canvasCss();
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css).not.toMatch(/<\/|undefined|NaN/);
  });
});
