/*
 * What: the export window.
 * Why:  the user takes the finished page along, in the format they can use right away.
 * How:  pick a format, look at the files, then copy one or download them all. A list on top
 *       names everything the page could not use, with a button that goes to the widget.
 * Connected files: App.tsx (opens it), export/index.ts (makes the files), export/dropped.ts
 *       (finds what is left out), lib/zip.ts (packs several files), studio/files.ts (downloads).
 * Imports:
 *   - lucide icons: the buttons
 *   - React hooks: the chosen format and file, and work that is not repeated on every change
 *   - findDropped: what the page could not use
 *   - FORMATS, fileName: the formats, and a file name for the project
 *   - zip: packs several files into one
 *   - types: project and page
 *   - WIDGETS: names of widgets
 *   - download, sizeWarning: save a file, and say when it is too large to open again
 *   - excerpt: a few words from a widget
 *   - Modal, Tabs: the window and its file tabs
 */
import { Check, Copy, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { findDropped } from '../export/dropped.ts';
import { fileName, FORMATS } from '../export/index.ts';
import { zip } from '../lib/zip.ts';
import type { Project } from '../model/types.ts';
import { WIDGETS } from '../widgets/index.ts';
import type { PageInfo } from '../widgets/render.tsx';
import { download, sizeWarning } from './files.ts';
import { excerpt } from './Layers.tsx';
import { Modal } from './Modal.tsx';
import { Tabs } from './ui.tsx';

/** Shortens stored images for reading; they are thousands of letters long. */
function readable(text: string): string {
  return text.replace(/(data:image\/[^"',;\\]+[;,])[^"'\\]{200,}/g, (all, start: string) => `${start}… ${Math.round(all.length / 1024)} KB of image data …`);
}

export function ExportDialog({ project, info, onShow, onClose }: { project: Project; info: PageInfo; onShow(id: string): void; onClose(): void }) {
  const [format, setFormat] = useState('html');
  const [open, setOpen] = useState('');
  // What happened to the last click on "Copy".
  const [copied, setCopied] = useState<'done' | 'failed'>();

  const { usage, build } = FORMATS[format];
  const files = useMemo(() => build(project, info), [build, project, info]);
  const file = files.find(({ name }) => name === open) ?? files[0];
  const shown = useMemo(() => readable(file.text), [file]);
  const warning = useMemo(() => (format === 'project' ? sizeWarning(file.text) : undefined), [format, file]);
  // A project file keeps everything, so nothing is missing from it.
  const dropped = useMemo(() => (format === 'project' ? [] : findDropped(info.nodes)), [format, info]);

  /** Copies the open file, with the images that the view shortens. */
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.text);
      setCopied('done');
    } catch {
      setCopied('failed');
    }
  };

  /** Downloads the file, or a zip when there are several. */
  const save = () => {
    if (files.length > 1) download(`${fileName(project.name)}-${format}.zip`, zip(files), 'application/zip');
    else download(file.name, file.text, file.name.endsWith('.json') ? 'application/json' : 'text/html');
  };

  return (
    <Modal title="Export" className="h-[min(760px,92dvh)] w-[min(1080px,94vw)]" onClose={onClose}>
      <div className="grid min-h-0 flex-1 grid-cols-[clamp(220px,27%,280px)_minmax(0,1fr)] border-t border-line">
        <div role="radiogroup" aria-label="Format" className="space-y-1.5 overflow-y-auto border-r border-line p-3">
          {Object.entries(FORMATS).map(([key, { label, description }]) => (
            <label key={key} className="relative block rounded-lg px-3 py-2.5 hover:bg-wash has-checked:bg-sky">
              {/* Invisible, but on top of the text, so it takes clicks and the focus. */}
              <input
                type="radio"
                name="format"
                className="peer absolute inset-0 cursor-pointer appearance-none rounded-lg"
                aria-describedby={`format-${key}`}
                checked={key === format}
                onChange={() => {
                  setFormat(key);
                  setCopied(undefined);
                }}
              />
              <span className="block text-[13px] font-semibold peer-checked:text-cobalt">{label}</span>
              <span id={`format-${key}`} className="block pt-0.5 text-xs leading-snug text-mid">
                {description}
              </span>
            </label>
          ))}
        </div>

        <div className="flex min-h-0 flex-col">
          {dropped.length > 0 && (
            <section aria-label="Left out of this export" className="flex-none bg-sand px-4 py-3 text-xs leading-snug text-rust">
              <h3 className="font-semibold">{dropped.length === 1 ? 'One thing does not work on this page' : `${dropped.length} things do not work on this page`}</h3>
              <ul className="mt-1.5 max-h-24 space-y-1.5 overflow-y-auto">
                {dropped.map(({ node, field, reason }, at) => (
                  // The same field can be listed twice, so the place in the list identifies it.
                  <li key={at} className="wrap-anywhere">
                    <button type="button" className="font-semibold underline underline-offset-2" onClick={() => onShow(node.id)}>
                      {`${[WIDGETS[node.type].label, excerpt(node)].filter(Boolean).join(' ')}: ${field}`}
                    </button>
                    {` – ${reason}`}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Tabs label="Files" tabs={Object.fromEntries(files.map(({ name }) => [name, name]))} value={file.name} onChange={(name) => (setOpen(name), setCopied(undefined))}>
            {/* Focusable, so that the arrow keys can scroll it. */}
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <pre tabIndex={0} aria-label={`Content of ${file.name}`} className="w-fit min-w-full p-4 font-mono text-xs leading-relaxed [font-variant-ligatures:none] focus-visible:-outline-offset-2">
              {shown}
            </pre>
          </Tabs>
          <footer className="flex flex-none items-center gap-2 border-t border-line px-4 py-3">
            <p role="status" className={`min-w-0 flex-1 text-xs leading-snug ${copied === 'failed' || warning ? 'text-ruby' : 'text-mid'}`}>
              {copied === 'failed' ? 'The browser did not allow copying. Click into the code, press Ctrl+A, then Ctrl+C.' : copied === 'done' ? `${file.name} is copied.` : (warning ?? usage)}
            </p>
            <button type="button" onClick={() => void copy()} className="flex h-9 flex-none items-center gap-1.5 rounded-md border border-edge px-3.5 text-[13px] font-semibold hover:bg-wash">
              {copied === 'done' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              Copy
            </button>
            <button type="button" onClick={save} className="flex h-9 flex-none items-center gap-1.5 rounded-md bg-ink px-3.5 text-[13px] font-semibold text-white hover:bg-cobalt">
              <Download size={15} aria-hidden="true" />
              {files.length > 1 ? 'Download zip' : 'Download'}
            </button>
          </footer>
        </div>
      </div>
    </Modal>
  );
}
