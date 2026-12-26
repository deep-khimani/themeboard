/*
 * What: the "Style" tab of the inspector.
 * Why:  the theme styles everything; here the user changes single things, for one screen size
 *       at a time, and can always go back to the theme.
 * How:  one row per style. An empty input shows the value that the page has now, read from the
 *       canvas. A changed style gets a button that resets it.
 * Connected files: studio/Inspector.tsx (uses it), model/styles.ts (the styles), studio/Canvas.tsx
 *       (the page that is measured).
 * Imports:
 *   - RotateCcw: the reset icon
 *   - React hooks and types: ids, measured values, the colour being typed
 *   - parseColor: reads a colour that the browser reports
 *   - Action: changes to the project
 *   - DEVICES, hasStyle, HIDE, STYLE_FIELDS and types: the styles and screen sizes
 *   - types: screen sizes, style values, widgets
 *   - THEMES: colours to suggest
 *   - WIDGETS: which styles a widget has, and where they apply
 *   - elementOf, FrameWindow: finds the widget on the canvas
 *   - shared controls
 */
import { RotateCcw } from 'lucide-react';
import { useEffect, useId, useState, type Dispatch } from 'react';
import { parseColor } from '../lib/color.ts';
import type { Action } from '../model/store.ts';
import { DEVICES, hasStyle, HIDE, STYLE_FIELDS, type StyleField, type StyleGroup } from '../model/styles.ts';
import type { Breakpoint, Project, StyleValue, WidgetNode } from '../model/types.ts';
import { THEMES } from '../themes/index.ts';
import { WIDGETS } from '../widgets/index.ts';
import { elementOf, type FrameWindow } from './Canvas.tsx';
import { Choice, IconButton, NumberInput, Switch } from './ui.tsx';

/** The headings of the panel, and the groups of styles below each. */
const SECTIONS: Readonly<Record<string, readonly StyleGroup[]>> = { Text: ['text', 'align'], 'Background and border': ['box'], Inside: ['gap'], 'Size and space around': ['size'] };

/** Which screen sizes a change applies to. */
const REACH: Record<Breakpoint, string> = {
  desktop: 'Applies to every screen size, unless tablet or mobile has its own value.',
  tablet: 'Applies to tablet and mobile, unless mobile has its own value.',
  mobile: 'Applies to mobile only.',
};

/** Writes a colour as #rrggbb, or nothing when it is clear. */
function toHex(css: string): string | undefined {
  const color = parseColor(css);
  if (!color || color[3] === 0) return undefined;
  return `#${color.slice(0, 3).map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;
}

/** Reads the values that the widget's styles have on the canvas right now. */
function measure(node: WidgetNode, view: FrameWindow): Record<string, string | undefined> {
  const outer = elementOf(view, node.id);
  if (!outer) return {};
  const { parts = {} } = WIDGETS[node.type];
  return Object.fromEntries(
    Object.entries(STYLE_FIELDS).map(([key, field]) => {
      // Some widgets take a style on an inner element, for example the box of a text input.
      const part = field.group === 'size' ? undefined : parts[field.group];
      const style = getComputedStyle((part && outer.querySelector(part)) || outer);
      const value = style.getPropertyValue(field.css[0]);
      if (field.kind === 'color') return [key, toHex(value)];
      if (field.kind === 'choice') return [key, value];
      // The browser reports these two in pixels, but they are set relative to the text size.
      const unit = key === 'lineHeight' || key === 'letterSpacing' ? parseFloat(style.fontSize) : 1;
      const number = parseFloat(value) / unit;
      // Widths come in pixels but are set in percent, so there is nothing useful to show.
      return [key, key === 'width' || Number.isNaN(number) ? undefined : `${+number.toFixed(2)}`];
    }),
  );
}

/** The action that changes one style at one screen size, or resets it. */
function styleAction(id: string, breakpoint: Breakpoint, key: string, value: StyleValue | undefined): Action {
  return { type: 'setStyle', id, breakpoint, key, value, at: Date.now() };
}

/** A colour, picked or typed as #rrggbb. */
function ColorInput({ id, label, value, now, onChange }: { id: string; label: string; value: string | undefined; now: string | undefined; onChange(value: string | undefined): void }) {
  // What is being typed, until it is a complete colour.
  const [draft, setDraft] = useState<string>();
  return (
    <div className="flex gap-1.5">
      <input
        type="color"
        aria-label={`${label}, color picker`}
        // The picker offers the theme's own colours.
        list="theme-colors"
        className="h-8 w-9 flex-none rounded-md border border-edge bg-white p-1"
        value={value ?? now ?? '#ffffff'}
        onChange={(event) => onChange(event.target.value)}
      />
      <input
        id={id}
        type="text"
        className="input font-mono text-xs"
        placeholder={now ?? 'None'}
        maxLength={7}
        spellCheck={false}
        value={draft ?? value ?? ''}
        onChange={(event) => {
          const typed = event.target.value.trim();
          setDraft(event.target.value);
          if (typed === '') onChange(undefined);
          // The "#" may be left out.
          else if (/^#?[0-9a-f]{6}$/i.test(typed)) onChange(`#${typed.replace('#', '').toLowerCase()}`);
        }}
        onBlur={() => setDraft(undefined)}
      />
    </div>
  );
}

/** One style: its name, its input and, when it was changed, a reset button. */
function StyleRow({ field, value, now, onChange }: { field: StyleField; value: StyleValue | undefined; now: string | undefined; onChange(value: StyleValue | undefined): void }) {
  const id = useId();
  return (
    // "minmax(0" lets the middle column get narrower than a slider would like to be.
    <div className="grid grid-cols-[90px_minmax(0,1fr)_24px] items-center gap-x-2">
      <label htmlFor={id} className={`text-[13px] leading-tight ${value === undefined ? '' : 'font-semibold text-cobalt'}`}>
        {field.label}
      </label>
      {field.kind === 'color' && <ColorInput id={id} label={field.label} value={value as string | undefined} now={now} onChange={onChange} />}
      {field.kind === 'choice' && <Choice id={id} label={field.label} options={field.options} value={value as string | undefined} room={16} onChange={onChange} />}
      {field.kind === 'number' && (
        <div className="flex items-center gap-2">
          <input
            type="range"
            aria-label={`${field.label}, slider`}
            className="min-w-0 flex-1 accent-cobalt"
            min={field.min}
            max={field.max}
            step={field.step}
            value={Number(value ?? now ?? field.min)}
            onChange={(event) => onChange(event.target.valueAsNumber)}
          />
          <NumberInput id={id} style={{ width: 60, paddingInline: 7 }} step={field.step} min={field.min} max={field.max} placeholder={now ?? 'Auto'} value={value as number | undefined} onChange={onChange} />
          <span className="w-4 flex-none text-xs text-mid">{field.unit}</span>
        </div>
      )}
      {value !== undefined && <IconButton icon={RotateCcw} label={`Reset ${field.label.toLowerCase()} to the theme`} className="size-6! text-cobalt!" onClick={() => onChange(undefined)} />}
    </div>
  );
}

export function StylePanel({ project, node, device, frame, dispatch }: { project: Project; node: WidgetNode; device: Breakpoint; frame: FrameWindow | null; dispatch: Dispatch<Action> }) {
  const styles = node.styles[device] ?? {};
  const changes = Object.values(node.styles).reduce((sum, size) => sum + Object.keys(size).length, 0);
  const [now, setNow] = useState<Record<string, string | undefined>>({});

  // Measured after the canvas has been drawn again. Two frames later the new width is in place.
  useEffect(() => {
    if (!frame) return;
    const timer = setTimeout(() => setNow(measure(node, frame)), 60);
    return () => clearTimeout(timer);
  }, [project, node, device, frame]);

  const colors = Object.values(THEMES[project.theme].tokens).filter((token) => /^#[0-9a-f]{6}$/i.test(token));
  return (
    <div className="space-y-5">
      <datalist id="theme-colors">
        {[...new Set(colors)].map((color) => (
          <option key={color} value={color}>
            {color}
          </option>
        ))}
      </datalist>
      <p className="rounded-md bg-wash px-3 py-2 text-xs leading-snug text-mid">
        <strong className="font-semibold text-ink">{`Styles for ${DEVICES[device].label.toLowerCase()}. `}</strong>
        {REACH[device]}
      </p>

      {Object.entries(SECTIONS)
        .map(([heading, groups]) => ({ heading, fields: Object.entries(STYLE_FIELDS).filter(([key, field]) => groups.includes(field.group) && hasStyle(node.type, key)) }))
        .filter(({ fields }) => fields.length > 0)
        .map(({ heading, fields }) => (
          <section key={heading} aria-label={heading} className="space-y-2">
            <h3 className="pb-0.5 text-xs font-semibold text-mid">{heading}</h3>
            {fields.map(([key, field]) => (
              <StyleRow key={key} field={field} value={styles[key]} now={now[key]} onChange={(value) => dispatch(styleAction(node.id, device, key, value))} />
            ))}
          </section>
        ))}

      {node.type !== 'page' && (
        <section aria-label="Visibility">
          <Switch label={`Hide on ${DEVICES[device].label.toLowerCase()}`} checked={styles[HIDE] === true} onChange={(hide) => dispatch(styleAction(node.id, device, HIDE, hide || undefined))} />
        </section>
      )}

      {changes > 0 && (
        <button type="button" onClick={() => dispatch({ type: 'resetStyles', id: node.id })} className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-edge text-[13px] font-medium hover:bg-wash">
          <RotateCcw size={14} aria-hidden="true" />
          {`Reset ${changes === 1 ? 'the change' : `all ${changes} changes`} to the theme`}
        </button>
      )}
    </div>
  );
}
