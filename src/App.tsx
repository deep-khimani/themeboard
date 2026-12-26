/*
 * What: the studio, the whole tool.
 * Why:  one place holds the state and connects the panels with each other.
 * How:  the reducer in model/store.ts holds the project; panels send it actions. This file also
 *       handles the keyboard shortcuts, messages to the user, opening and saving.
 * Connected files: main.tsx (starts it), studio/*.tsx (the panels), model/store.ts (the state),
 *       model/storage.ts (the saved project).
 * Imports:
 *   - X: closes a message
 *   - React hooks: state and side effects
 *   - FORMATS: the export formats, here for the project file
 *   - storage and store: loading, the reducer and its starting states
 *   - tree functions: build, count and find widgets
 *   - WidgetType, Breakpoint: names of widgets and screen sizes
 *   - WIDGETS, describePage: the widgets, and what the exports and the canvas know about a page
 *   - studio parts: the panels and their helpers
 */
import { X } from 'lucide-react';
import { useCallback, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState } from 'react';
import { FORMATS } from './export/index.ts';
import type { Loaded } from './model/storage.ts';
import { emptyProject, reducer, startState } from './model/store.ts';
import { flatten, make, MAX_NODES, pathTo, type Direction } from './model/tree.ts';
import type { Breakpoint, WidgetType } from './model/types.ts';
import { Canvas, type FrameWindow } from './studio/Canvas.tsx';
import { findUnreadable, type Unreadable } from './studio/contrast.ts';
import { placeFor } from './studio/dnd.ts';
import { ExportDialog } from './studio/ExportDialog.tsx';
import { download, readProjectFile, sizeWarning } from './studio/files.ts';
import { Inspector } from './studio/Inspector.tsx';
import { Layers } from './studio/Layers.tsx';
import { ShortcutsDialog } from './studio/Modal.tsx';
import { Palette } from './studio/Palette.tsx';
import { StatusBar } from './studio/StatusBar.tsx';
import { ThemesPanel } from './studio/ThemesPanel.tsx';
import { TopBar } from './studio/TopBar.tsx';
import { IconButton, Tabs } from './studio/ui.tsx';
import { useAutoSave } from './studio/useAutoSave.ts';
import { WIDGETS } from './widgets/index.ts';
import { describePage } from './widgets/render.tsx';

const PANELS = { add: 'Add', layers: 'Layers', themes: 'Themes' };
/** Alt with these keys moves the selected widget. */
const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'out', ArrowRight: 'in' };

/** A message to the user. Problems stay until they are closed. */
interface Notice {
  id: number;
  text: string;
  problem: boolean;
}

export function App({ loaded }: { loaded: Loaded }) {
  const [state, dispatch] = useReducer(reducer, loaded.project ?? emptyProject(), startState);
  const { project, selectedId } = state;
  const { root } = project;
  const [device, setDevice] = useState<Breakpoint>('desktop');
  const [preview, setPreview] = useState(false);
  const [panel, setPanel] = useState<keyof typeof PANELS>('add');
  const [dialog, setDialog] = useState<'export' | 'shortcuts' | null>(null);
  const [notices, setNotices] = useState<Notice[]>(loaded.problem ? [{ id: 0, text: loaded.problem, problem: true }] : []);
  // The window of the canvas, once it is there, and the texts in it that are hard to read.
  const [frame, setFrame] = useState<FrameWindow | null>(null);
  const [unreadable, setUnreadable] = useState<ReadonlyMap<string, Unreadable>>(new Map());
  const filePicker = useRef<HTMLInputElement>(null);

  const info = useMemo(() => describePage(root), [root]);
  const path = selectedId ? pathTo(root, selectedId) : [];

  /** Takes a message away. */
  const dismiss = (id: number) => setNotices((all) => all.filter((notice) => notice.id !== id));

  /** Shows a message. Plain information goes away by itself after a while. */
  const notify = useCallback((text: string, problem = false) => {
    const id = Date.now() + Math.random();
    // The same message is not shown twice.
    setNotices((all) => [...all.filter((notice) => notice.text !== text), { id, text, problem }]);
    if (!problem) setTimeout(() => setNotices((all) => all.filter((notice) => notice.id !== id)), 7000);
  }, []);

  const saved = useAutoSave(project, loaded.canSave, (text) => notify(text, true));

  /** Adds a widget next to the selected one. */
  const add = (type: WidgetType) => {
    const node = make([type]);
    const place = placeFor(root, node, selectedId);
    if (!place) notify(`A ${WIDGETS[type].label.toLowerCase()} does not fit here. Select another widget first.`);
    else if (flatten(root).length + flatten(node).length > MAX_NODES) notify(`A page can hold ${MAX_NODES} widgets at most.`);
    else dispatch({ type: 'insert', node, ...place });
  };

  /** Saves the project as a file that can be opened again later. */
  const saveFile = () => {
    const [{ name, text }] = FORMATS.project.build(project, info);
    download(name, text, 'application/json');
    const warning = sizeWarning(text);
    if (warning) notify(warning, true);
  };

  /** Asks before the page is replaced. Undo only lasts until the tab is closed or reloaded. */
  const mayReplace = () => root.children.length === 0 || window.confirm(`This replaces “${project.name}”. To keep it, cancel and choose “Save project file” first.\n\nReplace it?`);

  /** Opens a project file. When something is wrong with it, nothing changes. */
  const openFile = async (file: File | undefined) => {
    if (!file) return;
    const result = await readProjectFile(file);
    if (result.ok) {
      if (!mayReplace()) return;
      dispatch({ type: 'load', project: result.project });
      notify(`“${result.project.name}” is open. Undo brings back the page you had before.`);
    } else notify(`“${file.name}” was not opened. ${result.error} Your page has not changed.`, true);
  };

  /** Keyboard shortcuts, from the studio and from inside the canvas. */
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as Element;
    // `closest` is missing when nothing has the focus.
    const typing = target.closest?.('input, textarea, select, [contenteditable]');
    const command = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    // An open window has the keyboard for itself.
    if (document.querySelector('dialog[open]')) return;
    let action: (() => void) | undefined;

    if (command && key === 's') action = saveFile;
    // In the preview, keys belong to the page. A text edited in place has its own undo.
    else if (preview || typing?.matches('[contenteditable]')) return;
    else if (command && key === 'z') action = () => dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
    else if (command && key === 'y') action = () => dispatch({ type: 'redo' });
    // The rest acts on the selected widget, but never while the user is in an input.
    else if (typing || !selectedId) return;
    else if (command && key === 'd') action = () => dispatch({ type: 'duplicate', id: selectedId });
    else if (command) return;
    else if (key === 'delete' || key === 'backspace') action = () => dispatch({ type: 'remove', id: selectedId });
    else if (key === 'escape') action = () => dispatch({ type: 'select', id: null });
    else if (event.altKey && ARROWS[event.key]) action = () => dispatch({ type: 'step', id: selectedId, direction: ARROWS[event.key] });

    if (!action) return;
    // Otherwise the browser would save the page, set a bookmark or go back.
    event.preventDefault();
    action();
  };

  const onKey = useEffectEvent(onKeyDown);
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Measure the contrast after every change, once there is a short pause.
  useEffect(() => {
    if (!frame || preview) return;
    const timer = setTimeout(() => {
      const page = frame.document.querySelector('.page');
      if (page) setUnreadable(findUnreadable(page));
    }, 250);
    return () => clearTimeout(timer);
  }, [frame, preview, project, device]);

  // Read out by screen readers after every selection and move, for example "Text, 2 of 3 in Card".
  const [parent, node] = path.slice(-2);
  const announcement = !parent ? 'Nothing is selected' : !node ? 'Page' : `${WIDGETS[node.type].label}, ${parent.children.indexOf(node) + 1} of ${parent.children.length} in ${WIDGETS[parent.type].label}`;

  return (
    <div className="flex h-dvh flex-col bg-white font-sans text-ink antialiased">
      <TopBar
        name={project.name}
        onRename={(name) => dispatch({ type: 'rename', name, at: Date.now() })}
        device={device}
        onDevice={setDevice}
        preview={preview}
        onPreview={setPreview}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        onUndo={() => dispatch({ type: 'undo' })}
        onRedo={() => dispatch({ type: 'redo' })}
        onNew={() => mayReplace() && dispatch({ type: 'load', project: emptyProject() })}
        onOpen={() => filePicker.current?.click()}
        onSave={saveFile}
        onShortcuts={() => setDialog('shortcuts')}
        onExport={() => setDialog('export')}
      />
      <input
        ref={filePicker}
        type="file"
        accept=".json,application/json"
        aria-label="Project file"
        hidden
        onChange={(event) => {
          void openFile(event.target.files?.[0]);
          // Choosing the same file again must count as a change.
          event.target.value = '';
        }}
      />

      <main className="flex min-h-0 flex-1">
        {!preview && (
          <aside aria-label="Library" className="flex w-[clamp(232px,21vw,292px)] flex-none flex-col border-r border-line">
            <Tabs label="Library" tabs={PANELS} value={panel} onChange={setPanel}>
              {panel === 'add' && <Palette onAdd={add} />}
              {panel === 'layers' && <Layers root={root} selectedId={selectedId} device={device} unreadable={unreadable} dispatch={dispatch} />}
              {panel === 'themes' && <ThemesPanel theme={project.theme} onChange={(theme) => dispatch({ type: 'setTheme', theme, at: Date.now() })} />}
            </Tabs>
          </aside>
        )}
        <Canvas
          project={project}
          info={info}
          device={device}
          preview={preview}
          selectedId={selectedId}
          openTabs={state.openTabs}
          dispatch={dispatch}
          onKeyDown={onKeyDown}
          onNotice={notify}
          onFrame={setFrame}
          // With a page to look at, the themes are the next thing to try.
          onStart={() => setPanel('themes')}
        />
        {!preview && (
          <aside aria-label="Properties" className="flex w-[clamp(300px,24vw,340px)] flex-none flex-col border-l border-line">
            <Inspector project={project} selectedId={selectedId} device={device} frame={frame} unreadable={unreadable} dispatch={dispatch} />
          </aside>
        )}
      </main>
      {!preview && <StatusBar path={path.length ? path : [root]} unreadable={[...unreadable.keys()]} saved={saved} onSelect={(id) => dispatch({ type: 'select', id })} />}

      <p role="status" className="sr-only">
        {preview ? '' : announcement}
      </p>
      {dialog === 'shortcuts' && <ShortcutsDialog onClose={() => setDialog(null)} />}
      {dialog === 'export' && (
        <ExportDialog
          project={project}
          info={info}
          onClose={() => setDialog(null)}
          onShow={(id) => {
            setDialog(null);
            setPreview(false);
            dispatch({ type: 'select', id });
          }}
        />
      )}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-12 z-10 grid justify-items-center gap-2 px-4">
        {notices.map(({ id, text, problem }) => (
          <div key={id} className={`pointer-events-auto flex max-w-xl items-start gap-3 rounded-lg py-2.5 pr-2 pl-4 text-[13px] leading-snug shadow-pop ${problem ? 'bg-rose text-ruby' : 'bg-ink text-white'}`}>
            <p className="py-1">{text}</p>
            <IconButton icon={X} label="Close this message" className="size-7! text-current! hover:bg-black/10!" onClick={() => dismiss(id)} />
          </div>
        ))}
      </div>
    </div>
  );
}
