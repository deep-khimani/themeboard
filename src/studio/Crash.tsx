/*
 * What: the page that people see when the studio itself fails.
 * Why:  React removes everything after an error while drawing. Without this, the window would
 *       just be empty, and nobody would know that the work is still saved.
 * How:  React calls this component when something inside it fails. It then shows a message and
 *       buttons to get the work out. Only a class can do this in React.
 * Connected files: main.tsx (puts it around the studio), model/storage.ts (the saved project),
 *       studio/files.ts (downloads it).
 * Imports:
 *   - Component, ReactNode: the class to extend, and the type of its content
 *   - SAVE_KEY: where the project is stored
 *   - download: saves a file
 */
import { Component, type ReactNode } from 'react';
import { SAVE_KEY } from '../model/storage.ts';
import { download } from './files.ts';

/** Reads the saved project as text, or nothing when the browser blocks storage. */
function savedText(): string | null {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

/** Forgets the saved project, after a question, and starts again. */
function startEmpty(): void {
  if (!window.confirm('This deletes the page saved in this browser. Download it first if you want to keep it.\n\nDelete it and start with an empty page?')) return;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}

const BUTTON = 'h-9 rounded-md border border-edge px-3.5 text-[13px] font-semibold hover:bg-wash';

export class Crash extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  /** React calls this after an error. The error itself is already in the browser's console. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const text = savedText();
    return (
      <main role="alert" className="mx-auto max-w-lg px-6 py-24 font-sans text-sm text-ink">
        <h1 className="text-xl font-semibold">Themeboard has stopped</h1>
        <p className="py-4 leading-relaxed text-mid">Something went wrong. Reload to go on from the last saved version. If this happens again, download your page and start with an empty one.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BUTTON} onClick={() => location.reload()}>
            Reload
          </button>
          {text && (
            <>
              <button type="button" className={BUTTON} onClick={() => download('saved.project.json', text, 'application/json')}>
                Download my page
              </button>
              <button type="button" className={BUTTON} onClick={startEmpty}>
                Start with an empty page
              </button>
            </>
          )}
        </div>
      </main>
    );
  }
}
