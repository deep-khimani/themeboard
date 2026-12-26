/*
 * What: the bar at the top of the studio.
 * Why:  the actions for the whole project belong in one place that never moves.
 * How:  a menu for files, the project name, the device switch, undo and redo, and the buttons
 *       for preview and export. The menu is a native popover, so it closes by itself.
 * Connected files: App.tsx (uses it and does the work), favicon.svg (the logo).
 * Imports:
 *   - lucide icons: the buttons
 *   - ReactNode: type of content
 *   - logo: the icon as a part of the script ("inline"), so it cannot fail to load by itself
 *   - MAX_NAME: the longest project name
 *   - DEVICES: names and widths of the devices
 *   - Breakpoint: the screen sizes
 *   - IconButton: a button with only an icon
 */
import { ChevronDown, Download, Eye, Monitor, PenLine, Redo2, Smartphone, Tablet, Undo2 } from 'lucide-react';
import type { ReactNode } from 'react';
import logo from '../favicon.svg?inline';
import { MAX_NAME } from '../model/parse.ts';
import { DEVICES } from '../model/styles.ts';
import { BREAKPOINTS, type Breakpoint } from '../model/types.ts';
import { IconButton } from './ui.tsx';

const DEVICE_ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

interface TopBarProps {
  name: string;
  onRename(name: string): void;
  device: Breakpoint;
  onDevice(device: Breakpoint): void;
  preview: boolean;
  onPreview(preview: boolean): void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo(): void;
  onRedo(): void;
  onNew(): void;
  onOpen(): void;
  onSave(): void;
  onShortcuts(): void;
  onExport(): void;
}

/** One entry of the menu. Choosing it also closes the menu. */
function MenuItem({ onClick, children, keys }: { onClick(): void; children: ReactNode; keys?: string }) {
  return (
    <button type="button" popoverTarget="project-menu" popoverTargetAction="hide" onClick={onClick} className="flex h-8 w-full items-center justify-between gap-6 rounded-md px-2.5 text-left text-[13px] hover:bg-wash">
      {children}
      {keys && <span className="text-xs text-mid">{keys}</span>}
    </button>
  );
}

export function TopBar(props: TopBarProps) {
  const { device, preview } = props;
  return (
    <header className="grid h-[52px] flex-none grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-line bg-white px-2.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <button type="button" popoverTarget="project-menu" aria-label="Project menu" title="Project menu" className="flex h-9 flex-none items-center gap-1 rounded-md px-1.5 hover:bg-wash">
          <img src={logo} alt="" width={24} height={24} />
          <ChevronDown size={13} aria-hidden="true" />
        </button>
        <div id="project-menu" popover="auto" className="fixed top-12 left-2.5 m-0 w-60 rounded-lg border border-line bg-white p-1.5 text-ink shadow-pop">
          <MenuItem onClick={props.onNew}>New page</MenuItem>
          <MenuItem onClick={props.onOpen}>Open project file…</MenuItem>
          <MenuItem onClick={props.onSave} keys="Ctrl+S">
            Save project file
          </MenuItem>
          <hr className="my-1.5 border-line" />
          <MenuItem onClick={props.onShortcuts}>Keyboard shortcuts</MenuItem>
        </div>
        <input
          aria-label="Project name"
          className="h-8 min-w-20 rounded-md px-2 text-sm font-semibold field-sizing-content hover:bg-wash"
          value={props.name}
          maxLength={MAX_NAME}
          spellCheck={false}
          onChange={(event) => props.onRename(event.target.value)}
        />
      </div>

      <div role="radiogroup" aria-label="Screen size" className="flex rounded-lg bg-wash p-0.5">
        {BREAKPOINTS.map((size) => {
          const Icon = DEVICE_ICONS[size];
          return (
            <label key={size} title={`${DEVICES[size].label}, ${DEVICES[size].width} px`} className="relative grid h-8 w-11 place-items-center rounded-md text-mid hover:text-ink has-checked:bg-white has-checked:text-ink has-checked:shadow-sm">
              {/* Invisible, but on top of the icon, so it takes clicks and the focus. */}
              <input type="radio" name="device" aria-label={DEVICES[size].label} checked={size === device} onChange={() => props.onDevice(size)} className="absolute inset-0 cursor-pointer appearance-none rounded-md" />
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            </label>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-1.5">
        <IconButton icon={Undo2} label="Undo" keys="Ctrl+Z" disabled={preview || !props.canUndo} onClick={props.onUndo} />
        <IconButton icon={Redo2} label="Redo" keys="Ctrl+Shift+Z" disabled={preview || !props.canRedo} onClick={props.onRedo} />
        <button type="button" onClick={() => props.onPreview(!preview)} className="ml-1.5 flex h-8 items-center gap-1.5 rounded-md border border-edge px-3 text-[13px] font-semibold hover:bg-wash">
          {preview ? <PenLine size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          {preview ? 'Back to editing' : 'Preview'}
        </button>
        <button type="button" onClick={props.onExport} className="flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-[13px] font-semibold text-white hover:bg-cobalt">
          <Download size={15} aria-hidden="true" />
          Export
        </button>
      </div>
    </header>
  );
}
