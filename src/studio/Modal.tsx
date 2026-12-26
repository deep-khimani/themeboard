/*
 * What: a window over the studio, and the one that lists the keyboard shortcuts.
 * Why:  exporting and help need room of their own without leaving the project.
 * How:  a native <dialog>. The browser keeps the focus inside, closes it with Escape and gives
 *       the focus back afterwards.
 * Connected files: App.tsx (opens them), studio/ExportDialog.tsx (uses Modal).
 * Imports:
 *   - X: the close icon
 *   - React hooks and types: opening the dialog, content
 *   - IconButton: the close button
 */
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { IconButton } from './ui.tsx';

/** A window over the studio. It is open for as long as it is rendered. */
export function Modal({ title, className, onClose, children }: { title: string; className: string; onClose(): void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // In development React runs effects twice, and an open dialog cannot be opened again.
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);
  return (
    // The keyboard closes a dialog with Escape; the click is only for the area around it.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      // The content fills the whole dialog, so a click on the element itself was beside it.
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className={`m-auto rounded-xl bg-white p-0 text-ink shadow-pop backdrop:bg-ink/45 ${className}`}
    >
      <div className="flex h-full flex-col">
        <header className="flex flex-none items-center justify-between py-3 pr-3 pl-5">
          <h2 className="text-base font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" onClick={() => dialog.current!.close()} />
        </header>
        {children}
      </div>
    </dialog>
  );
}

/** Every shortcut, with what it does. App.tsx and studio/Layers.tsx carry them out. */
const SHORTCUTS = [
  ['Enter', 'Add the chosen widget (in the Add panel)'],
  ['↑ ↓ ← →', 'Walk through the page (in the Layers panel)'],
  ['Alt+↑, Alt+↓', 'Move the widget up or down'],
  ['Alt+→, Alt+←', 'Move the widget into or out of a container'],
  ['Double-click', 'Edit a text on the page; Escape when done'],
  ['Ctrl+D', 'Duplicate the widget'],
  ['Delete, Backspace', 'Delete the widget'],
  ['Escape', 'Select nothing'],
  ['Ctrl+Z', 'Undo'],
  ['Ctrl+Shift+Z', 'Redo'],
  ['Ctrl+S', 'Save a project file'],
] as const;

export function ShortcutsDialog({ onClose }: { onClose(): void }) {
  return (
    <Modal title="Keyboard shortcuts" className="w-[460px]" onClose={onClose}>
      <dl className="px-5 pb-5 text-[13px]">
        {SHORTCUTS.map(([keys, action]) => (
          <div key={keys} className="flex justify-between gap-6 border-t border-line py-2">
            <dt className="flex-none font-semibold">{keys}</dt>
            <dd className="text-right text-mid">{action}</dd>
          </div>
        ))}
      </dl>
      <p className="px-5 pb-5 text-xs text-mid">On a Mac, use ⌘ instead of Ctrl and Option instead of Alt.</p>
    </Modal>
  );
}
