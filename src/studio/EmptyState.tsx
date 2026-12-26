/*
 * What: what the canvas shows while the page is empty.
 * Why:  a blank page says nothing about what to do next. One click on a layout fills it, and the
 *       themes have something to show right away.
 * How:  a small window over the middle of the page. Around it, the page still takes drops; the
 *       window takes them too, so nothing dropped on it is lost.
 * Connected files: studio/Canvas.tsx (shows it), starters/index.ts (the layouts), studio/dnd.ts.
 * Imports:
 *   - Dispatch, Action: changes to the project
 *   - Project: type of a project
 *   - STARTERS, buildStarter: the layouts
 *   - currentDrag, endDrag: the widget being dragged
 */
import type { Dispatch } from 'react';
import type { Action } from '../model/store.ts';
import type { Project } from '../model/types.ts';
import { buildStarter, STARTERS } from '../starters/index.ts';
import { currentDrag, endDrag } from './dnd.ts';

export function EmptyState({ project, dispatch, onStart }: { project: Project; dispatch: Dispatch<Action>; onStart(): void }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-y-auto p-4">
      {/* The handlers are only for dragging; the keyboard way is Enter in the Add panel. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <section
        aria-label="Start a page"
        className="@container pointer-events-auto w-full max-w-[580px] rounded-xl border border-line bg-white p-5 shadow-pop"
        // Without this call the browser refuses the drop.
        onDragOver={(event) => currentDrag() && event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const drag = currentDrag();
          if (drag) dispatch({ type: 'insert', node: drag.node, parentId: 'page', index: 0 });
          endDrag();
        }}
      >
        <h2 className="text-lg font-semibold">Start with a layout</h2>
        <p className="pt-1 text-[13px] leading-snug text-mid">Pick one and try it in every theme. Or build your own: click a widget on the left, or drag it here.</p>
        <ul className="grid gap-2.5 pt-4 @md:grid-cols-2">
          {STARTERS.map((starter) => (
            <li key={starter.name}>
              <button
                type="button"
                className="flex w-full items-center gap-3.5 rounded-lg border border-line p-2.5 text-left hover:border-cobalt hover:bg-sky"
                onClick={() => {
                  // Name and theme stay as they are. Undo brings back the empty page.
                  dispatch({ type: 'load', project: { ...project, root: buildStarter(starter) } });
                  onStart();
                }}
              >
                <svg viewBox="0 0 96 60" className="w-24 flex-none rounded bg-wash fill-edge/60" aria-hidden="true">
                  {starter.sketch.map(([x, y, width, height]) => (
                    <rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} rx={1.5} />
                  ))}
                </svg>
                <span>
                  <span className="block text-[13px] leading-tight font-semibold">{starter.name}</span>
                  <span className="block pt-1 text-xs leading-snug text-mid">{starter.description}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
