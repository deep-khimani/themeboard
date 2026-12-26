/*
 * @vitest-environment happy-dom
 *
 * What: tests of auto-save.
 * Why:  it keeps the only copy of the user's work.
 * How:  draws a component that does nothing but save, and changes its project. happy-dom
 *       imitates the browser (the first line asks for it).
 * Connected files: studio/useAutoSave.ts, model/storage.ts.
 * Imports:
 *   - act, createRoot, Root: draw a component and wait until React is done
 *   - vitest: test functions
 *   - SAVE_KEY, emptyProject, Project: the stored project
 *   - useAutoSave: the hook under test
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SAVE_KEY } from '../model/storage.ts';
import { emptyProject } from '../model/store.ts';
import type { Project } from '../model/types.ts';
import { useAutoSave } from './useAutoSave.ts';

let root: Root;
let shown: HTMLElement;
const onProblem = vi.fn();
const first = emptyProject();
const second: Project = { ...first, name: 'Second' };

/** Runs the hook and shows its state. */
function Saver({ project }: { project: Project }) {
  return useAutoSave(project, true, onProblem);
}
/** Hands a project to the hook. */
const change = (project: Project) => act(() => root.render(<Saver project={project} />));
/** Lets the short pause before saving go by. */
const pause = () => act(() => void vi.advanceTimersByTime(1000));
/** The name of the stored project. */
const stored = () => JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}').name;
/** Whether the browser would ask before the page closes. */
const asks = () => {
  let asked = false;
  act(() => {
    asked = !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  });
  return asked;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear();
  onProblem.mockClear();
  shown = document.createElement('div');
  root = createRoot(shown);
  change(first);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('saves shortly after a change', () => {
  change(second);
  expect(stored()).toBeUndefined();
  pause();
  expect(stored()).toBe('Second');
});

it('saves the last change when the page closes, without asking', () => {
  change(second);
  expect(asks()).toBe(false);
  expect(stored()).toBe('Second');
});

// Phones close a page without "beforeunload".
it.each([
  ['hidden', () => document.dispatchEvent(new Event('visibilitychange'))],
  ['closed', () => window.dispatchEvent(new Event('pagehide'))],
])('saves the last change at once when the page is %s', (_, leave) => {
  change(second);
  act(() => void leave());
  expect(stored()).toBe('Second');
});

it('stops when another tab has saved, and never writes over its version', () => {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...first, name: 'Other tab' }));
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key: SAVE_KEY })));
  expect(shown.textContent).toBe('off');
  expect(onProblem).toHaveBeenCalledOnce();
  change(second);
  pause();
  expect(stored()).toBe('Other tab');
  expect(asks()).toBe(true);
});

it('says once that the storage is full, and asks before the page closes', () => {
  vi.stubGlobal('localStorage', {
    setItem: () => {
      throw new DOMException('full', 'QuotaExceededError');
    },
  });
  change(second);
  pause();
  change({ ...second, name: 'Third' });
  pause();
  expect(shown.textContent).toBe('failed');
  expect(onProblem).toHaveBeenCalledOnce();
  expect(asks()).toBe(true);
});
