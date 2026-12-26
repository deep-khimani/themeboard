/*
 * @vitest-environment happy-dom
 * @vitest-environment-options { "settings": { "enableIframePageLoading": true, "handleDisabledFileLoadingAsSuccess": true, "fetch": { "virtualServers": [{ "url": "http://localhost:3000", "directory": "." }] } } }
 *
 * What: tests of everything in the studio that protects the user's work.
 * Why:  a lost page cannot be brought back, and a missing question would only be noticed too late.
 * How:  uses the whole studio like a person: typing on the page, Ctrl+S, "New page", closing the
 *       tab. happy-dom imitates the browser (the first line asks for it). The second line lets it
 *       load canvas.html from this folder into the canvas.
 * Connected files: App.tsx, main.tsx, studio/Canvas.tsx, studio/Crash.tsx, canvas.html.
 * Imports:
 *   - act, createRoot, Root: draw the studio and wait until React is done
 *   - vitest: test functions
 *   - App: the studio
 *   - serializeProject: writes a project as text
 *   - SAVE_KEY: where the project is stored
 *   - emptyProject, make: build a page
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './App.tsx';
import { serializeProject } from './model/parse.ts';
import { SAVE_KEY } from './model/storage.ts';
import { emptyProject } from './model/store.ts';
import { make } from './model/tree.ts';

let root: Root;
let shown: HTMLElement;
/** Stands in for the browser's question, "OK" or "Cancel". */
const confirm = vi.fn<() => boolean>();

/** A project with one heading. */
const projectWith = (text: string) => {
  const project = emptyProject();
  project.root.children = [make(['heading', { text }])];
  return project;
};
/** The text of the heading in a stored project. */
const headingIn = (stored: string | null) => JSON.parse(stored ?? 'null')?.root.children[0].props.text;
/** What the page on the canvas shows. */
const onPage = () => shown.querySelector('iframe')!.contentDocument!.querySelector('.page')!.textContent;
/** Clicks the button with this text. */
const click = (text: string) => act(() => [...document.querySelectorAll('button')].find((button) => button.textContent === text)!.click());

/** Opens the studio with a heading on the page. */
const open = async (text: string) => {
  act(() => root.render(<App loaded={{ project: projectWith(text), canSave: true }} />));
  await act(() => new Promise((resolve) => shown.querySelector('iframe')!.addEventListener('load', resolve)));
};
/** Double-clicks the heading and types a new text, without leaving it. */
const type = (text: string) => {
  const heading = shown.querySelector('iframe')!.contentDocument!.querySelector<HTMLElement>('[data-edit]')!;
  act(() => void heading.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
  heading.textContent = text;
  return heading;
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('confirm', confirm);
  // happy-dom measures nothing, so this tells the canvas how much room it has.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      report: (entries: object[]) => void;
      constructor(report: (entries: object[]) => void) {
        this.report = report;
      }
      observe() {
        this.report([{ contentRect: { width: 1280, height: 800 } }]);
      }
      disconnect() {}
    },
  );
  localStorage.clear();
  confirm.mockReset();
  shown = document.body.appendChild(document.createElement('div'));
  root = createRoot(shown);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('saves a text that is still being typed when the tab closes', async () => {
  await open('Old text');
  type('New text');
  act(() => void window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
  expect(headingIn(localStorage.getItem(SAVE_KEY))).toBe('New text');
});

it('puts a text that is still being typed into the file that Ctrl+S saves', async () => {
  const file = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file');
  // happy-dom would open the link instead of downloading it.
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();
  await open('Old text');
  const heading = type('New text');
  act(() => void heading.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })));
  expect(headingIn(await (file.mock.calls[0][0] as Blob).text())).toBe('New text');
});

it('says so when a typed text is too long', async () => {
  await open('Old text');
  const heading = type('x'.repeat(301));
  act(() => heading.blur());
  expect(onPage()).toBe('x'.repeat(300));
  expect(shown.textContent).toContain('This text can hold 300 characters. The rest was cut off.');
});

it('asks before "New page" replaces the page', async () => {
  await open('My heading');
  confirm.mockReturnValue(false);
  click('New page');
  expect(confirm).toHaveBeenCalledOnce();
  expect(onPage()).toBe('My heading');
  confirm.mockReturnValue(true);
  click('New page');
  expect(onPage()).toBe('');
});

it('asks before a file replaces the page', async () => {
  await open('My heading');
  /** Chooses a project file in the file window. */
  const choose = () =>
    act(async () => {
      confirm.mockClear();
      const input = shown.querySelector<HTMLInputElement>('[aria-label="Project file"]')!;
      const file = new File([serializeProject(projectWith('Other heading'))], 'other.project.json');
      Object.defineProperty(input, 'files', { configurable: true, value: [file] });
      input.dispatchEvent(new Event('change', { bubbles: true }));
      // Reading the file takes a moment.
      await vi.waitUntil(() => confirm.mock.calls.length > 0);
    });
  confirm.mockReturnValue(false);
  await choose();
  expect(onPage()).toBe('My heading');
  confirm.mockReturnValue(true);
  await choose();
  expect(onPage()).toBe('Other heading');
});

it('shows how to get the work out when the studio fails', async () => {
  // React reports the error in the console, as it should.
  vi.spyOn(console, 'error').mockReturnValue();
  vi.doMock('./App.tsx', () => ({
    App: () => {
      throw new Error('broken');
    },
  }));
  localStorage.setItem(SAVE_KEY, serializeProject(projectWith('My heading')));
  shown.appendChild(document.createElement('div')).id = 'root';
  await act(() => import('./main.tsx'));
  expect([...document.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Reload', 'Download my page', 'Start with an empty page']);
  confirm.mockReturnValue(false);
  click('Start with an empty page');
  expect(confirm).toHaveBeenCalledOnce();
  expect(headingIn(localStorage.getItem(SAVE_KEY))).toBe('My heading');
});
