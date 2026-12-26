/*
 * What: auto-save in the browser's localStorage.
 * Why:  a closed tab or a crash must not lose work.
 * How:  the whole project is stored as one text. A damaged copy is moved to a backup key and
 *       never overwritten before that worked. Nothing here throws; the studio shows the messages.
 * Connected files: App.tsx (loads and saves), model/parse.ts (checks the text).
 * Imports:
 *   - parseProject, serializeProject: text to project and back
 *   - Project: type of a project
 */
import { parseProject, serializeProject } from './parse.ts';
import type { Project } from './types.ts';

export const SAVE_KEY = 'themeboard:project';
export const BACKUP_KEY = 'themeboard:backup';

export interface Loaded {
  /** The saved project, or null to start clean. */
  project: Project | null;
  /** What to tell the user when something went wrong. */
  problem?: string;
  /** False when auto-save has to stay off, because it would destroy the only copy. */
  canSave: boolean;
}

/** Loads the auto-saved project. A damaged one is kept under the backup key. */
export function loadProject(): Loaded {
  let text: string | null;
  try {
    text = localStorage.getItem(SAVE_KEY);
  } catch {
    // Some browsers block storage completely, for example with cookies turned off.
    return { project: null, canSave: false, problem: 'This browser blocks storage, so your work is not saved automatically. Use “Save project file” to keep it.' };
  }
  if (text === null) return { project: null, canSave: true };

  const result = parseProject(text);
  if (result.ok) return { project: result.project, canSave: true };
  try {
    localStorage.setItem(BACKUP_KEY, text);
    return {
      project: null,
      canSave: true,
      problem: `Your saved project could not be opened. ${result.error} A copy is kept in this browser’s storage under “${BACKUP_KEY}”, and you are starting with an empty page.`,
    };
  } catch {
    // No room for the copy: leave the original alone instead of saving over it.
    return {
      project: null,
      canSave: false,
      problem: `Your saved project could not be opened. ${result.error} There is no room for a backup copy, so auto-save is off to protect it. Use “Save project file” to keep new work.`,
    };
  }
}

/** Saves the project. Returns a message for the user when it did not work. */
export function saveProject(project: Project): string | undefined {
  try {
    localStorage.setItem(SAVE_KEY, serializeProject(project));
    return undefined;
  } catch {
    return 'Auto-save failed because this browser’s storage is full. Your work is still open here: use “Save project file” to keep it.';
  }
}
