/*
 * What: the live page in the middle of the studio.
 * Why:  people should work on the real page, with real widths and real styles, not on a drawing
 *       of it.
 * How:  canvas.html runs in an iframe that is exactly as wide as the chosen device and is
 *       scaled down to fit. React draws the page into it with the same function the exports use.
 *       While editing, this file catches all mouse events and turns them into selecting, moving
 *       and typing. In the preview the page works by itself.
 * Connected files: canvas.html and canvas/frame.ts (the page inside), canvas/edit.css (marks),
 *       widgets/render.tsx (draws the page), export/css.ts (styles), studio/dnd.ts (drops),
 *       App.tsx (uses it).
 * Imports:
 *   - React hooks, Dispatch, createPortal: state, side effects, drawing into the iframe
 *   - flushSync: draws a change at once instead of a moment later
 *   - editCss: the styles for editing, as text
 *   - canvasCss: the styles of all widgets and themes
 *   - maxLength: how long a text may be
 *   - Action: changes to the project
 *   - DEVICES, overridesCss: device widths, and the user's own styles as CSS
 *   - find: looks up a widget
 *   - types: project and screen sizes
 *   - THEMES, fontsUrl: the theme's page colour and fonts
 *   - WIDGETS, renderPage, PageInfo: the widgets and the function that draws them
 *   - drag functions: start, follow and finish a drag
 *   - EmptyState: starter layouts while there are no widgets
 */
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type RefObject } from 'react';
import { createPortal, flushSync } from 'react-dom';
import editCss from '../canvas/edit.css?raw';
import { canvasCss } from '../export/css.ts';
import { maxLength } from '../model/schema.ts';
import type { Action } from '../model/store.ts';
import { DEVICES, overridesCss } from '../model/styles.ts';
import { find } from '../model/tree.ts';
import type { Breakpoint, Project } from '../model/types.ts';
import { THEMES } from '../themes/index.ts';
import { fontsUrl } from '../themes/theme.ts';
import { WIDGETS } from '../widgets/index.ts';
import { renderPage, type PageInfo } from '../widgets/render.tsx';
import { currentDrag, endDrag, spotAt, startDrag } from './dnd.ts';
import { EmptyState } from './EmptyState.tsx';

/** The window of canvas.html. canvas/frame.ts adds startPage to it. */
export type FrameWindow = Window & typeof globalThis & { startPage(): () => void };

interface CanvasProps {
  project: Project;
  info: PageInfo;
  device: Breakpoint;
  preview: boolean;
  selectedId: string | null;
  openTabs: Readonly<Record<string, string>>;
  dispatch: Dispatch<Action>;
  /** The studio's keyboard shortcuts also work while the page has the focus. */
  onKeyDown(event: KeyboardEvent): void;
  /** Shows a message to the user. */
  onNotice(text: string): void;
  /** Hands out the page's window, so that others can measure the page. */
  onFrame(frame: FrameWindow | null): void;
  /** Called after the user has chosen a starter layout. */
  onStart(): void;
}

// These styles never change, so they are put together once.
const SHARED_CSS = canvasCss();

/** Finds the element of a widget on the canvas. */
export function elementOf(view: Window | null, id: string | null): HTMLElement | null {
  return view && id ? view.document.querySelector<HTMLElement>(`[data-node-id="${id}"]`) : null;
}

/** The element under the pointer that stands for a widget: the widget itself, or its tab button. */
function widgetAt(event: Event): Element | null {
  // `closest` is missing when the event comes from the document instead of an element.
  return (event.target as Element).closest?.('[data-tab-of], [data-node-id]') ?? null;
}

/** The widget id that belongs to such an element. */
function idOf(element: Element | null): string | null {
  return element?.getAttribute('data-tab-of') ?? element?.getAttribute('data-node-id') ?? null;
}

/** The canvas: works out the size and zoom, and shows the page in it. */
export function Canvas(props: CanvasProps) {
  const { device, preview, project, dispatch, onStart } = props;
  const stage = useRef<HTMLDivElement>(null);
  // How much room there is for the page, in pixels.
  const [room, setRoom] = useState({ width: 0, height: 0 });
  // Where the page was scrolled to, so that the preview opens at the same place.
  const scroll = useRef(0);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  const full = preview && device === 'desktop';
  // The desktop preview uses a wide window completely; otherwise a device has its own width.
  const width = full ? Math.max(DEVICES.desktop.width, room.width) : DEVICES[device].width;
  const scale = Math.min(1, room.width / width);

  return (
    <div className={`desk flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-hidden ${full ? '' : 'px-6 pb-6'}`}>
      {!full && (
        <p className="flex h-9 flex-none items-center gap-2 text-xs text-mid">
          <span className="font-medium text-ink">{DEVICES[device].label}</span>
          {`${width} px, shown at ${Math.round(scale * 100)}%`}
        </p>
      )}
      <div ref={stage} className="flex min-h-0 w-full flex-1 justify-center">
        {room.width > 0 && (
          <div className={`relative h-full overflow-hidden bg-white ${full ? '' : 'rounded-lg shadow-sheet'}`} style={{ width: width * scale }}>
            {/* A new key starts with a fresh page: no open dialogs, first tabs, empty forms. */}
            <Frame key={preview ? 'preview' : 'edit'} {...props} width={width} height={room.height / scale} scale={scale} scroll={scroll} />
            {!preview && project.root.children.length === 0 && <EmptyState project={project} dispatch={dispatch} onStart={onStart} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** Lays one of the marks over an area of the page, or hides it. */
function place(mark: HTMLElement | null, area: { left: number; top: number; width: number; height: number } | undefined, view: Window) {
  if (!mark) return;
  mark.hidden = !area;
  if (!area) return;
  // Areas are measured from the visible part, marks from the start of the page.
  Object.assign(mark.style, { left: `${area.left + view.scrollX}px`, top: `${area.top + view.scrollY}px`, width: `${area.width}px`, height: `${area.height}px` });
}

/** The page itself, in its iframe. */
function Frame({ project, info, device, preview, selectedId, openTabs, dispatch, onKeyDown, onNotice, onFrame, width, height, scale, scroll }: Omit<CanvasProps, 'onStart'> & { width: number; height: number; scale: number; scroll: RefObject<number> }) {
  const { root, theme } = project;
  // The iframe's window and the style sheet with the user's own styles, once it has loaded.
  const [frame, setFrame] = useState<{ view: FrameWindow; own: CSSStyleSheet } | null>(null);
  const hoverMark = useRef<HTMLDivElement>(null);
  const selectedMark = useRef<HTMLDivElement>(null);
  const dropMark = useRef<HTMLDivElement>(null);
  /** The element whose text is being edited in place. */
  const typing = useRef<HTMLElement | null>(null);

  /** Prepares the empty page after it has loaded. */
  const onLoad = (view: FrameWindow) => {
    // Style sheets made by script are allowed by the security policy; <style> elements are not.
    // They have to come from the same window as the page.
    const shared = new view.CSSStyleSheet();
    shared.replaceSync(preview ? SHARED_CSS : SHARED_CSS + editCss);
    const own = new view.CSSStyleSheet();
    view.document.adoptedStyleSheets = [shared, own];
    setFrame({ view, own });
  };

  // One pixel on the user's screen, for the marks and labels of canvas/edit.css.
  useLayoutEffect(() => {
    frame?.view.document.body.style.setProperty('--unit', `${1 / scale}px`);
  }, [frame, scale]);

  // The user's own styles change together with the widgets, before anything is painted.
  useLayoutEffect(() => {
    if (!frame) return;
    frame.own.replaceSync(overridesCss(info.nodes, info.names));
    // Browsers choose capitals, line breaks and some letters by the language.
    frame.view.document.documentElement.setAttribute('lang', String(info.nodes[0].props.language) || 'en');
  }, [frame, info]);

  // The fonts of the theme.
  useEffect(() => {
    const { fonts } = THEMES[theme];
    if (!frame || fonts.length === 0) return;
    const link = frame.view.document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontsUrl(fonts);
    frame.view.document.head.append(link);
    return () => link.remove();
  }, [frame, theme]);

  // Others may use the page while it is there.
  useEffect(() => {
    onFrame(frame?.view ?? null);
    return () => onFrame(null);
  }, [frame, onFrame]);

  // Continue where the page was scrolled to before, and remember it for the next switch.
  useLayoutEffect(() => {
    if (!frame) return;
    const { view } = frame;
    view.scrollTo({ top: scroll.current, behavior: 'instant' });
    const remember = () => {
      scroll.current = view.scrollY;
    };
    view.addEventListener('scroll', remember);
    return () => view.removeEventListener('scroll', remember);
  }, [frame, scroll]);

  // The preview behaves like the finished page.
  useEffect(() => (frame && preview ? frame.view.startPage() : undefined), [frame, preview]);

  /** Moves the selection mark to where the selected widget is now. */
  const followSelection = useEffectEvent(() => {
    if (!frame) return;
    const area = elementOf(frame.view, selectedId)?.getBoundingClientRect();
    place(selectedMark.current, area && (area.width || area.height) ? area : undefined, frame.view);
    // Too close to the top of the page for the name to fit above.
    selectedMark.current?.toggleAttribute('data-top', (area?.top ?? 0) + frame.view.scrollY < 24 / scale);
  });

  // The mark follows whenever the widget or the page changes size, for example when a font
  // arrives. A navbar that stays at the top also moves while scrolling.
  useEffect(() => {
    if (!frame || preview) return;
    const { view } = frame;
    const observer = new view.ResizeObserver(followSelection);
    observer.observe(view.document.body);
    const element = elementOf(view, selectedId);
    if (element) observer.observe(element);
    view.addEventListener('scroll', followSelection);
    return () => {
      observer.disconnect();
      view.removeEventListener('scroll', followSelection);
    };
  }, [frame, preview, info, selectedId, theme, openTabs]);

  // A widget selected in the layers list may be out of sight.
  useEffect(() => {
    const element = elementOf(frame?.view ?? null, selectedId);
    const area = element?.getBoundingClientRect();
    if (area && (area.bottom < 0 || area.top > frame!.view.innerHeight)) element!.scrollIntoView({ block: 'center' });
  }, [frame, selectedId, device]);

  /** Editing: a click selects a widget. Nothing on the page reacts. */
  const onClick = useEffectEvent((event: Event) => {
    if (typing.current?.contains(event.target as Node)) return;
    event.preventDefault();
    event.stopPropagation();
    place(hoverMark.current, undefined, frame!.view);
    const id = idOf(widgetAt(event));
    // A click on the name of the selected widget changes nothing.
    if (id) dispatch({ type: 'select', id });
  });

  /** Puts the text that is still being typed into the project, at once. */
  const storeTyping = () => flushSync(() => typing.current?.blur());

  /** Editing: a double click on a text lets the user type right there. */
  const onDoubleClick = useEffectEvent((event: Event) => {
    const widget = widgetAt(event);
    const element = (event.target as Element).closest<HTMLElement>('[data-edit]') ?? widget?.querySelector<HTMLElement>('[data-edit]');
    const node = find(root, idOf(element?.closest('[data-node-id]') ?? null));
    const key = element?.dataset.edit ?? '';
    const field = node && WIDGETS[node.type].fields[key];
    if (!element || typing.current || field?.kind !== 'text') return;

    const original = element.textContent ?? '';
    // The mouse cannot select text inside something that can be dragged.
    const movable = [...frame!.view.document.querySelectorAll<HTMLElement>('[draggable="true"]')].filter((outer) => outer.contains(element));
    for (const outer of movable) outer.draggable = false;
    typing.current = element;
    element.contentEditable = 'plaintext-only';
    element.focus();
    frame!.view.getSelection()?.selectAllChildren(element);

    const controller = new AbortController();
    /** Stores the new text when the user leaves it. */
    const finish = () => {
      controller.abort();
      // Line breaks are either real ones or <br> elements, depending on the browser.
      const text = [...element.childNodes].map((part) => (part.nodeName === 'BR' ? '\n' : (part.textContent ?? ''))).join('');
      typing.current = null;
      element.removeAttribute('contenteditable');
      for (const outer of movable) outer.draggable = true;
      // React expects the text it wrote. It draws the new one when the project changes.
      element.textContent = original;
      const typed = field.long ? text.trimEnd() : text.replace(/\s+/g, ' ').trim();
      const value = typed.slice(0, maxLength(field));
      if (value !== typed) onNotice(`This text can hold ${maxLength(field)} characters. The rest was cut off.`);
      if (value !== original) dispatch({ type: 'setProps', id: node!.id, props: { [key]: value }, at: Date.now() });
    };
    element.addEventListener('blur', finish, { signal: controller.signal });
    // The tab may close before that. "capture" comes before auto-save, which then saves the text too.
    window.addEventListener('beforeunload', storeTyping, { capture: true, signal: controller.signal });
    element.addEventListener(
      'keydown',
      ({ key: pressed, ctrlKey, metaKey }) => {
        // Enter ends a short text. In a long one it starts a new line.
        if (pressed === 'Escape' || (pressed === 'Enter' && (!field.long || ctrlKey || metaKey))) element.blur();
      },
      { signal: controller.signal },
    );
  });

  /** Editing: shows a thin line around the widget under the pointer. */
  const onHover = useEffectEvent((event: Event) => {
    const element = event.type === 'mouseover' && !currentDrag() ? widgetAt(event) : null;
    const id = idOf(element);
    place(hoverMark.current, id && id !== 'page' && id !== selectedId ? element!.getBoundingClientRect() : undefined, frame!.view);
  });

  /** Editing: starts moving a widget, or the selected one when it is dragged by its name. */
  const onDragStart = useEffectEvent((event: DragEvent) => {
    const byName = (event.target as Element).closest?.('.studio-name');
    const node = find(root, byName ? selectedId : idOf(widgetAt(event)));
    if (typing.current || !node || node.type === 'page') {
      event.preventDefault();
      return;
    }
    startDrag(event, { node, isNew: false }, WIDGETS[node.type].label);
    dispatch({ type: 'select', id: node.id });
  });

  /** Editing: shows where the dragged widget would land. */
  const onDragOver = useEffectEvent((event: DragEvent) => {
    const drag = currentDrag();
    if (!drag) return;
    const spot = spotAt(root, drag.node, event.target as Element, event.clientX, event.clientY);
    place(hoverMark.current, undefined, frame!.view);
    place(dropMark.current, spot?.area, frame!.view);
    dropMark.current?.toggleAttribute('data-inside', spot?.inside ?? false);
    // Without this call the browser shows "not allowed" and refuses the drop.
    if (spot) event.preventDefault();
    event.dataTransfer!.dropEffect = spot ? (drag.isNew ? 'copy' : 'move') : 'none';
  });

  /** Editing: the drag has left the page or has ended. */
  const onDragEnd = useEffectEvent((event: DragEvent) => {
    // Moving from one element to the next also sends "dragleave", but names the next one.
    if (event.type === 'dragleave' && event.relatedTarget) return;
    place(dropMark.current, undefined, frame!.view);
    if (event.type === 'dragend') endDrag();
  });

  /** Editing: puts the widget down. */
  const onDrop = useEffectEvent((event: DragEvent) => {
    event.preventDefault();
    const drag = currentDrag();
    const spot = drag && spotAt(root, drag.node, event.target as Element, event.clientX, event.clientY);
    place(dropMark.current, undefined, frame!.view);
    endDrag();
    if (!drag || !spot) return;
    const { parentId, index } = spot;
    dispatch(drag.isNew ? { type: 'insert', node: drag.node, parentId, index } : { type: 'move', id: drag.node.id, parentId, index });
  });

  /** Preview: other websites open in a new tab, so that the preview stays. */
  const onLink = useEffectEvent((event: Event) => {
    const address = (event.target as Element).closest?.('a[href]')?.getAttribute('href');
    if (!address || address.startsWith('#')) return;
    event.preventDefault();
    window.open(address, '_blank', 'noopener,noreferrer');
  });

  /** Preview: forms with an address would send real data, so they only say so. */
  const onSubmit = useEffectEvent((event: Event) => {
    const address = (event.target as Element).getAttribute('action');
    if (address === null) return;
    event.preventDefault();
    onNotice(`The preview sends nothing. On the finished page this form goes to ${address}.`);
  });

  const onKey = useEffectEvent(onKeyDown);

  // Listening on the way down to the element ("capture") comes before everything on the page.
  useEffect(() => {
    if (!frame) return;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const page = frame.view.document;
    if (preview) {
      page.addEventListener('click', onLink, options);
      page.addEventListener('submit', onSubmit, options);
    } else {
      page.addEventListener('click', onClick, options);
      // The middle mouse button would open links in a new tab.
      page.addEventListener('auxclick', (event) => event.preventDefault(), options);
      page.addEventListener('dblclick', onDoubleClick, options);
      page.addEventListener('mouseover', onHover, options);
      page.addEventListener('mouseout', onHover, options);
      page.addEventListener('dragstart', onDragStart, options);
      page.addEventListener('dragover', onDragOver, options);
      page.addEventListener('dragleave', onDragEnd, options);
      page.addEventListener('dragend', onDragEnd, options);
      page.addEventListener('drop', onDrop, options);
    }
    page.addEventListener(
      'keydown',
      (event) => {
        // Ctrl+S also saves the text that is still being typed.
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') storeTyping();
        onKey(event);
      },
      options,
    );
    return () => controller.abort();
  }, [frame, preview]);

  const page = useMemo(() => renderPage(info, { theme, editing: !preview, openTabs: preview ? {} : openTabs }), [info, theme, preview, openTabs]);
  const selected = find(root, selectedId);

  return (
    <>
      <iframe
        src="./canvas.html"
        title={preview ? 'Preview of the page' : 'Page being edited'}
        // While editing, the layers list is the keyboard way through the page.
        tabIndex={preview ? undefined : -1}
        onLoad={(event) => onLoad(event.currentTarget.contentWindow as FrameWindow)}
        // The theme's page colour avoids a white flash while the page loads.
        style={{ width, height, transform: `scale(${scale})`, transformOrigin: '0 0', background: THEMES[theme].tokens.bg }}
      />
      {frame &&
        createPortal(
          <>
            {page}
            {!preview && (
              <div className="studio-marks" aria-hidden="true">
                <div ref={hoverMark} className="studio-hover" hidden />
                <div ref={selectedMark} className="studio-selected" hidden>
                  <div className="studio-name" draggable={selected?.type !== 'page'}>
                    {selected && WIDGETS[selected.type].label}
                  </div>
                </div>
                <div ref={dropMark} className="studio-drop" hidden />
              </div>
            )}
          </>,
          frame.view.document.body,
        )}
    </>
  );
}
