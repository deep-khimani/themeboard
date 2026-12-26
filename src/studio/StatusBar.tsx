/*
 * What: the bar at the bottom of the studio.
 * Why:  it answers three quiet questions: where am I, is everything readable, is it saved?
 * How:  the way from the page to the selected widget as buttons, the number of texts that are
 *       hard to read, and the state of auto-save.
 * Connected files: App.tsx (uses it), studio/useAutoSave.ts (the state), studio/contrast.ts.
 * Imports:
 *   - lucide icons: separator, warning, saved, not saved
 *   - WidgetNode: type of a widget
 *   - WIDGETS: names of the widgets
 *   - SaveState: the states of auto-save
 */
import { ChevronRight, CircleCheck, CircleSlash, TriangleAlert } from 'lucide-react';
import type { WidgetNode } from '../model/types.ts';
import { WIDGETS } from '../widgets/index.ts';
import type { SaveState } from './useAutoSave.ts';

const SAVE_TEXT: Record<SaveState, string> = { saved: 'Saved in this browser', failed: 'Not saved: storage is full', off: 'Auto-save is off' };

export function StatusBar({ path, unreadable, saved, onSelect }: { path: WidgetNode[]; unreadable: string[]; saved: SaveState; onSelect(id: string): void }) {
  return (
    <footer className="flex h-8 flex-none items-center gap-4 border-t border-line bg-white px-3 text-xs">
      <nav aria-label="Selected widget" className="min-w-0 flex-1">
        <ol className="flex items-center overflow-hidden">
          {path.map((node, at) => (
            <li key={node.id} className="flex min-w-0 items-center">
              {at > 0 && <ChevronRight size={13} className="flex-none text-mid" aria-hidden="true" />}
              <button type="button" aria-current={at === path.length - 1 ? 'true' : undefined} onClick={() => onSelect(node.id)} className="truncate rounded px-1 py-0.5 text-mid hover:bg-wash hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink focus-visible:-outline-offset-2">
                {WIDGETS[node.type].label}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {unreadable.length > 0 && (
        <button type="button" onClick={() => onSelect(unreadable[0])} className="flex flex-none items-center gap-1.5 rounded bg-sand px-2 py-0.5 font-medium text-rust hover:underline">
          <TriangleAlert size={13} aria-hidden="true" />
          {unreadable.length === 1 ? '1 widget is hard to read' : `${unreadable.length} widgets are hard to read`}
        </button>
      )}
      <p role="status" className={`flex flex-none items-center gap-1.5 ${saved === 'saved' ? 'text-mid' : 'font-medium text-ruby'}`}>
        {saved === 'saved' ? <CircleCheck size={13} aria-hidden="true" /> : <CircleSlash size={13} aria-hidden="true" />}
        {SAVE_TEXT[saved]}
      </p>
    </footer>
  );
}
