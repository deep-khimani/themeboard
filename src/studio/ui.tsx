/*
 * What: small controls that several parts of the studio share.
 * Why:  one version of a button, tab list, choice or number input keeps the studio consistent,
 *       and keyboard and screen reader support is written once.
 * How:  thin components around native elements, styled with Tailwind classes.
 * Connected files: App.tsx and all studio/*.tsx files that show controls.
 * Imports:
 *   - LucideIcon: type of an icon component
 *   - useId, useState: unique element ids, and the text being typed
 *   - ComponentProps, KeyboardEvent, ReactNode: types of element properties, events and content
 */
import type { LucideIcon } from 'lucide-react';
import { useId, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';

/** A square button that shows only an icon. Its label is read out and appears as a tooltip. */
export function IconButton({ icon: Icon, label, keys, className = '', ...props }: { icon: LucideIcon; label: string; keys?: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={keys ? `${label} (${keys})` : label}
      className={`grid size-8 flex-none place-items-center rounded-md text-ink hover:bg-wash disabled:text-edge disabled:hover:bg-transparent ${className}`}
      {...props}
    >
      <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
}

/** Tabs with their panel. Arrow keys move between the tabs. */
export function Tabs<T extends string>({ label, tabs, value, onChange, children }: { label: string; tabs: Record<T, string>; value: T; onChange: (tab: NoInfer<T>) => void; children: ReactNode }) {
  const id = useId();
  const names = Object.keys(tabs) as T[];

  /** Opens the tab beside the open one. The list wraps around at both ends. */
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const next = names[(names.indexOf(value) + step + names.length) % names.length];
    onChange(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };

  return (
    <>
      <div role="tablist" aria-label={label} className="flex flex-none gap-4 border-b border-line px-4">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-${name}`}
            aria-controls={`${id}-panel`}
            aria-selected={name === value}
            // Only the open tab is a tab stop; the arrow keys reach the others.
            tabIndex={name === value ? 0 : -1}
            onClick={() => onChange(name)}
            onKeyDown={onKeyDown}
            className="-mb-px h-10 border-b-2 border-transparent text-[13px] font-medium text-mid hover:text-ink aria-selected:border-ink aria-selected:text-ink"
          >
            {tabs[name]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`} className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>
    </>
  );
}

/**
 * One of several values: buttons in a row when they fit, a drop-down list when they do not.
 * `room` is the number of letters that fit into the row.
 */
export function Choice({ id, label, options, value, room = 25, onChange }: { id: string; label: string; options: Readonly<Record<string, string>>; value: string | undefined; room?: number; onChange(value: string): void }) {
  const entries = Object.entries(options);
  if (entries.length > 4 || entries.map(([, text]) => text).join('').length > room) {
    return (
      <select id={id} aria-label={label} className="input" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        {/* Shown while the theme decides. */}
        {value === undefined && <option value="">Theme</option>}
        {entries.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    );
  }
  return (
    <div role="radiogroup" aria-label={label} className="flex h-8 w-full rounded-md bg-wash p-0.5">
      {entries.map(([key, text]) => (
        <label key={key} className="relative flex-1">
          {/* The radio button is invisible but covers the whole button, so it takes clicks and focus. */}
          <input type="radio" name={id} className="peer absolute inset-0 cursor-pointer appearance-none rounded" checked={value === key} onChange={() => onChange(key)} />
          <span className="pointer-events-none grid h-full place-items-center rounded px-1.5 text-[12px] font-medium whitespace-nowrap text-mid peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-sm">{text}</span>
        </label>
      ))}
    </div>
  );
}

/** A number input that only passes on numbers within its limits. */
export function NumberInput({ value, min, max, whole = false, onChange, ...props }: { value: number | undefined; min: number; max: number; whole?: boolean; onChange(value: number | undefined): void } & Omit<ComponentProps<'input'>, 'value' | 'min' | 'max' | 'onChange'>) {
  // What is being typed. "1" on the way to "1200" may be too small, so it is not passed on yet.
  const [draft, setDraft] = useState<string>();
  return (
    <input
      type="number"
      className="input tabular-nums"
      value={draft ?? value ?? ''}
      min={min}
      max={max}
      onChange={(event) => {
        setDraft(event.target.value);
        const typed = event.target.valueAsNumber;
        const number = whole ? Math.round(typed) : typed;
        // An empty field means "no value"; the caller decides whether that is allowed.
        if (event.target.value === '') onChange(undefined);
        else if (number >= min && number <= max) onChange(number);
      }}
      // Leaving the field shows the value that counts.
      onBlur={() => setDraft(undefined)}
      {...props}
    />
  );
}

/** An on/off switch with its label. */
export function Switch({ label, checked, onChange, describedBy }: { label: ReactNode; checked: boolean; onChange(checked: boolean): void; describedBy?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-[13px]">
      {label}
      <input
        type="checkbox"
        role="switch"
        // The native checkbox reports its state by itself; the linter wants it spelled out.
        aria-checked={checked}
        aria-describedby={describedBy}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-[18px] w-8 flex-none cursor-pointer appearance-none rounded-full bg-edge transition-colors before:block before:size-3.5 before:translate-x-0.5 before:translate-y-0.5 before:rounded-full before:bg-white before:transition-transform checked:bg-cobalt checked:before:translate-x-4"
      />
    </label>
  );
}
