/*
 * @vitest-environment happy-dom
 *
 * What: tests of the script that runs in every exported page.
 * Why:  a dialog that does not open or a form that loses its answer breaks finished pages.
 * How:  draws widgets the way an export does, starts the script and clicks on them, in a page
 *       that happy-dom imitates (the first line asks for it).
 * Connected files: runtime/page.js, widgets/render.tsx.
 * Imports:
 *   - renderToStaticMarkup: turns the widgets into HTML text
 *   - vitest: test functions
 *   - make, describePage, renderPage: build and draw widgets
 *   - startPage: the script under test
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it } from 'vitest';
import { make } from '../model/tree.ts';
import type { WidgetNode } from '../model/types.ts';
import { describePage, renderPage } from '../widgets/render.tsx';
import { startPage } from './page.js';

let stop = () => {};
afterEach(() => stop());

/** Puts a page with these widgets into the document and starts its script. */
const show = (...children: WidgetNode[]) => {
  document.body.innerHTML = renderToStaticMarkup(renderPage(describePage({ ...make(['page']), children }), { theme: 'minimalism' }));
  stop = startPage();
};
/** Finds an element that must be there. */
const get = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

it('opens a dialog and closes it again', () => {
  const dialog = make(['dialog']);
  show(make(['button', { action: 'dialog', dialog: dialog.id }]), dialog);
  expect(get<HTMLDialogElement>('dialog').open).toBe(false);
  get('[data-open-dialog]').click();
  expect(get<HTMLDialogElement>('dialog').open).toBe(true);
  get('[data-close-dialog]').click();
  expect(get<HTMLDialogElement>('dialog').open).toBe(false);
});

it('closes a dialog at once when it cannot be seen, because it would block the page', () => {
  const dialog = make(['dialog']);
  show(make(['button', { action: 'dialog', dialog: dialog.id }]), dialog);
  // What a browser reports for something inside a hidden widget.
  get('dialog').getClientRects = () => [] as unknown as DOMRectList;
  get('[data-open-dialog]').click();
  expect(get<HTMLDialogElement>('dialog').open).toBe(false);
});

it('shows one tab at a time', () => {
  show(make(['tabs']));
  const shown = () => [...document.querySelectorAll<HTMLElement>('[role="tabpanel"]')].map((panel) => !panel.hidden);
  expect(shown()).toEqual([true, false]);
  document.querySelectorAll<HTMLElement>('[role="tab"]')[1].click();
  expect(shown()).toEqual([false, true]);
});

it('confirms a form without an address, and leaves one with an address to the browser', () => {
  /** Sends the form and tells whether the script has stopped the browser from sending it. */
  const stopped = () => !get('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  show(make(['form', { message: 'Got it' }]));
  expect(stopped()).toBe(true);
  expect(get('.ui-toast').textContent).toBe('Got it');
  stop();
  show(make(['form', { sendTo: 'https://example.com/' }]));
  expect(stopped()).toBe(false);
});

it.each(['reset', 'dataset', 'closest'])('confirms a form that has a field named %s', (name) => {
  show(make(['form', { message: 'Got it' }, [['input', { name }]]]));
  // Browsers let a field with such a name hide the form's own function. happy-dom may not.
  Object.defineProperty(get('form'), name, { value: get('input') });
  get('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  expect(get('.ui-toast').textContent).toBe('Got it');
});

it('shows and hides a widget, and says which of the two it is', () => {
  const text = make(['text', { startHidden: true }]);
  show(make(['button', { action: 'toggle', target: text.id }]), text);
  const state = () => [get('.ui-text').hidden, get('[data-toggle]').getAttribute('aria-expanded')];
  expect(state()).toEqual([true, 'false']);
  get('[data-toggle]').click();
  expect(state()).toEqual([false, 'true']);
});

it('keeps one radio button chosen per name, also across forms', () => {
  show(make(['form', {}, [['radio', { checked: true }]]]), make(['form', {}, [['radio', { checked: true }]]]));
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  expect(radios.map((radio) => radio.checked)).toEqual([true, false]);
  radios[1].checked = true;
  radios[1].dispatchEvent(new Event('change', { bubbles: true }));
  expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
});
