/*
 * What: saves the project by itself while the user works.
 * Why:  a closed tab, a crash or a full storage must not lose work without a word.
 * How:  writes shortly after the last change, and at once when the page is left. When another
 *       tab saves its version, this one stops, so that they do not overwrite each other.
 * Connected files: App.tsx (uses it), model/storage.ts (writes to localStorage).
 * Imports:
 *   - React hooks: state and side effects
 *   - SAVE_KEY, saveProject: where and how the project is stored
 *   - Project: type of a project
 */
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SAVE_KEY, saveProject } from '../model/storage.ts';
import type { Project } from '../model/types.ts';

/** "off" means that saving would destroy something, so it has stopped for good. */
export type SaveState = 'saved' | 'failed' | 'off';

export function useAutoSave(project: Project, allowed: boolean, onProblem: (text: string) => void): SaveState {
  const [state, setState] = useState<SaveState>(allowed ? 'saved' : 'off');
  // The project as it was last written. At the start that is the one that was loaded.
  const written = useRef(project);

  /** Writes the project if it has changed. */
  const save = useEffectEvent(() => {
    if (state === 'off' || written.current === project) return;
    const problem = saveProject(project);
    if (!problem) written.current = project;
    // Said once, not again after every change.
    else if (state !== 'failed') onProblem(problem);
    setState(problem ? 'failed' : 'saved');
  });

  /** Lets the browser ask before the page closes, when the last changes could not be saved. */
  const onLeave = useEffectEvent((event: BeforeUnloadEvent) => {
    save();
    if (written.current !== project) event.preventDefault();
  });

  /** Stops saving when another tab has saved. The browser sends this event to all other tabs. */
  const onOtherTab = useEffectEvent((event: StorageEvent) => {
    if (event.key !== SAVE_KEY || state === 'off') return;
    setState('off');
    onProblem('Another tab saved its version of the project, so auto-save is off here. Reload this tab to continue with that version, or use “Save project file” to keep this one.');
  });

  // Wait for a short pause, so that typing does not write the whole project on every key.
  useEffect(() => {
    const timer = setTimeout(save, 400);
    return () => clearTimeout(timer);
  }, [project]);

  // The page may close before the pause is over. Phones only send "visibilitychange".
  useEffect(() => {
    window.addEventListener('beforeunload', onLeave);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    window.addEventListener('storage', onOtherTab);
    return () => {
      window.removeEventListener('beforeunload', onLeave);
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
      window.removeEventListener('storage', onOtherTab);
    };
  }, []);

  return state;
}
