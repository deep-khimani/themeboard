/*
 * What: the form widgets: Form, Button, Text input, Text area, Select, Checkbox, Radio button,
 *       Radio group, Switch, Slider and File upload.
 * Why:  real pages collect input, and every input needs a label that belongs to it.
 * How:  native HTML inputs, so keyboards, phones and screen readers work without extra code.
 *       Themes style them through the shared .ui-control and .ui-check-input classes.
 * Connected files: widgets/define.ts (the contract), widgets/index.ts (registers them),
 *       runtime/page.js (sliders, forms, messages, dialogs).
 * Imports:
 *   - lucide icons: pictures for the palette
 *   - ReactElement: type of an input element
 *   - safeUrl: checks the address a form sends to
 *   - common helpers: link attributes, splitting text into lines
 *   - RenderContext, defineWidget: the widget contract
 *   - icon: draws icons inside buttons
 */
import { ChevronDown, CircleDot, FileUp, ListChecks, MousePointerClick, SlidersHorizontal, SquareCheck, SquarePen, TextCursorInput, TextInitial, ToggleRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { safeUrl } from '../lib/url.ts';
import type { Fields } from '../model/schema.ts';
import type { Behavior } from '../runtime/behaviors.ts';
import { lines, linkProps } from './common.ts';
import { defineWidget, type RenderContext } from './define.ts';
import { icon } from './icons.tsx';

/** Fields that every input has. */
const inputFields = {
  label: { kind: 'text', label: 'Label', default: 'Label' },
  name: { kind: 'text', label: 'Field name', default: '', max: 60, hint: 'The name of this value when the form is sent.' },
  required: { kind: 'toggle', label: 'Must be filled in', default: false },
} as const satisfies Fields;
const helpField = { kind: 'text', label: 'Help text', default: '', max: 300 } as const;

/** Puts a label above an input and a help text below it, and links the three. */
function field(name: string, p: { label: string; help: string; required: boolean }, ctx: RenderContext, input: ReactElement) {
  return (
    <div className="ui-field ui-wide">
      <label className="ui-label" htmlFor={`${name}-input`}>
        <span {...ctx.edit('label')}>{p.label}</span>
        {p.required && <span aria-hidden="true">*</span>}
      </label>
      {input}
      {p.help && (
        <p className="ui-help" id={`${name}-help`}>
          {p.help}
        </p>
      )}
    </div>
  );
}

/** The attributes that link an input to its label, help text and form. */
function inputProps(name: string, p: { name: string; help: string; required: boolean }) {
  return {
    id: `${name}-input`,
    name: p.name || name,
    required: p.required || undefined,
    'aria-describedby': p.help ? `${name}-help` : undefined,
  };
}

/** CSS that all labelled inputs share. */
const FIELD_CSS = `.ui-field { display: flex; flex-direction: column; gap: 0.45em; text-align: left; }
.ui-label { display: flex; gap: 0.25em; width: fit-content; font-size: 0.92em; font-weight: 600; line-height: 1.4; }
.ui-help { font-size: 0.875em; color: var(--muted); }
.ui-control {
  width: 100%;
  min-height: 2.9em;
  padding: 0.65em 0.9em;
  line-height: 1.4;
  color: var(--field-text);
  background: var(--field);
  border: max(1px, var(--border-width)) solid var(--field-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-field);
}
/* Example text takes its colour from the input, because inputs keep their own colour in strong sections. */
.ui-control::placeholder { color: inherit; opacity: 0.72; }
`;

/** CSS that checkboxes, radio buttons and switches share. */
const CHECK_CSS = `.ui-check { display: flex; align-items: flex-start; gap: 0.65em; width: fit-content; line-height: 1.45; cursor: pointer; }
.ui-check-input {
  flex: none;
  display: grid;
  place-content: center;
  appearance: none;
  width: 1.4em;
  height: 1.4em;
  cursor: pointer;
  background: var(--field);
  border: max(1.5px, var(--border-width)) solid var(--field-border);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-field);
  transition: background-color var(--speed), border-color var(--speed);
}
.ui-check-input:checked { background: var(--primary); border-color: var(--primary); box-shadow: none; }
/* The check mark is a clipped square, so it can take the theme's colour. */
.ui-check-input::before {
  content: '';
  width: 0.8em;
  height: 0.8em;
  background: var(--on-primary);
  clip-path: polygon(14% 47%, 0 62%, 38% 100%, 100% 18%, 85% 6%, 37% 70%);
  scale: 0;
  transition: scale var(--speed);
}
.ui-check-input:checked::before { scale: 1; }
/* High contrast mode paints over custom drawings, so it gets the browser's own box. */
@media (forced-colors: active) { .ui-check-input { appearance: auto; } }
`;

const RADIO_CSS = `.ui-check-input:where([type='radio']) { border-radius: 50%; }
.ui-check-input:where([type='radio'])::before { width: 0.62em; height: 0.62em; border-radius: 50%; clip-path: none; }
`;

export const forms = {
  // Holds inputs and sends them, or just confirms when it has no address.
  form: defineWidget({
    label: 'Form',
    category: 'Forms',
    icon: SquarePen,
    accepts: true,
    styles: ['text', 'align', 'box', 'gap', 'size'],
    start: [['input', { label: 'Name' }], ['input', { label: 'Email', type: 'email', required: true }], ['button', { label: 'Send', action: 'submit' }]],
    fields: {
      sendTo: { kind: 'url', label: 'Send to', default: '', use: 'form', hint: 'The address of a form service. Without one, the form sends nothing and only shows the message below.' },
      message: { kind: 'text', label: 'Message after sending', default: 'Thank you!', max: 200, when: { sendTo: [''] } },
    },
    behaviors: () => ['toast', 'form'],
    css: `.ui-form { display: flex; flex-direction: column; gap: calc(var(--space) * 18px); }
`,
    render: ({ p, children }) => {
      const action = safeUrl(p.sendTo, 'form');
      return (
        // Without this encoding, a file upload would send only the name of the file.
        <form className="ui-form ui-wide" {...(action ? { action, method: 'post', encType: 'multipart/form-data' } : { 'data-message': p.message })}>
          {children}
        </form>
      );
    },
  }),

  // One widget for buttons and button-like links. Its action decides which one it becomes.
  button: defineWidget({
    label: 'Button',
    category: 'Forms',
    icon: MousePointerClick,
    styles: ['text', 'align', 'box', 'size'],
    fields: {
      label: { kind: 'text', label: 'Label', default: 'Button', max: 80 },
      variant: { kind: 'choice', label: 'Look', default: 'primary', options: { primary: 'Main', secondary: 'Second', outline: 'Outline', ghost: 'Text only', danger: 'Danger' } },
      size: { kind: 'choice', label: 'Size', default: 'medium', options: { small: 'Small', medium: 'Medium', large: 'Large' } },
      icon: { kind: 'icon', label: 'Icon', default: '' },
      iconSide: { kind: 'choice', label: 'Icon position', default: 'start', options: { start: 'Before the text', end: 'After the text', only: 'Icon only' }, hint: 'With “Icon only”, screen readers still read the label.' },
      action: {
        kind: 'choice',
        label: 'On click',
        default: 'none',
        tab: 'interactions',
        options: { none: 'Nothing', link: 'Open a link', dialog: 'Open a dialog', close: 'Close this dialog', toggle: 'Show or hide a widget', message: 'Show a message', submit: 'Send the form', reset: 'Clear the form' },
      },
      href: { kind: 'url', label: 'Link', default: '#', use: 'link', tab: 'interactions', when: { action: ['link'] } },
      newTab: { kind: 'toggle', label: 'Open in a new tab', default: false, tab: 'interactions', when: { action: ['link'] } },
      dialog: { kind: 'target', label: 'Dialog', default: '', of: 'dialog', tab: 'interactions', when: { action: ['dialog'] } },
      target: { kind: 'target', label: 'Widget', default: '', of: 'any', tab: 'interactions', when: { action: ['toggle'] } },
      message: { kind: 'text', label: 'Message', default: 'Done!', max: 200, tab: 'interactions', when: { action: ['message'] } },
      tone: { kind: 'choice', label: 'Message color', default: 'success', options: { info: 'Info', success: 'Success', warning: 'Warning', danger: 'Danger' }, tab: 'interactions', when: { action: ['message'] } },
    },
    behaviors: ({ action }) => {
      const needed: Record<string, Behavior[]> = { dialog: ['dialog'], close: ['dialog'], toggle: ['toggle'], message: ['toast'] };
      return needed[String(action)] ?? [];
    },
    css: `.ui-button {
  --align: center;
  display: inline-flex;
  align-items: center;
  justify-content: var(--align);
  gap: 0.5em;
  width: fit-content;
  max-width: 100%;
  min-height: 2.9em;
  padding: 0.6em 1.3em;
  font-weight: var(--button-weight);
  line-height: 1.2;
  letter-spacing: var(--button-spacing);
  text-align: center;
  text-decoration: none;
  text-transform: var(--button-case);
  color: var(--text);
  background: transparent;
  border: var(--border-width) solid transparent;
  border-radius: var(--radius-button);
  cursor: pointer;
  transition: transform var(--speed), box-shadow var(--speed), background-color var(--speed), color var(--speed);
}
.ui-button:hover { transform: var(--move-hover); }
.ui-button:active { transform: var(--move-press); }
.ui-button:where([data-variant='primary']) { background: var(--primary); color: var(--on-primary); box-shadow: var(--shadow-button); }
.ui-button:where([data-variant='secondary']) { background: var(--accent); color: var(--on-accent); box-shadow: var(--shadow-button); }
.ui-button:where([data-variant='danger']) { background: var(--on-danger); color: var(--danger); box-shadow: var(--shadow-button); }
.ui-button:where([data-variant='outline']) { border: max(1px, var(--border-width)) solid var(--field-border); color: var(--link); }
.ui-button:where([data-variant='ghost']) { color: var(--link); }
.ui-button:where([data-variant='primary'], [data-variant='secondary'], [data-variant='danger']):hover { box-shadow: var(--shadow-hover); }
.ui-button:where([data-variant='primary'], [data-variant='secondary'], [data-variant='danger']):active { box-shadow: var(--shadow-press); }
.ui-button:where([data-size='small']) { min-height: 2.4em; padding: 0.4em 0.95em; font-size: 0.9em; }
.ui-button:where([data-size='large']) { min-height: 3.2em; padding: 0.75em 1.7em; font-size: 1.1em; }
.ui-button:where([data-icon='only']) { aspect-ratio: 1; padding: 0.6em; }
`,
    render: ({ p, ctx }) => {
      const only = p.icon !== '' && p.iconSide === 'only';
      const look = { className: 'ui-button', 'data-variant': p.variant, 'data-size': p.size, 'data-icon': only ? 'only' : undefined };
      const content = (
        <>
          {p.iconSide !== 'end' && icon(p.icon)}
          <span className={only ? 'ui-hidden' : undefined} {...ctx.edit('label')}>
            {p.label}
          </span>
          {p.iconSide === 'end' && icon(p.icon)}
        </>
      );
      // Something that opens an address is a link, also when it looks like a button.
      if (p.action === 'link') {
        return (
          <a {...look} {...linkProps(p.href, p.newTab)}>
            {content}
          </a>
        );
      }
      const actions: Record<string, object> = {
        dialog: { 'data-open-dialog': ctx.idOf(p.dialog) },
        close: { 'data-close-dialog': '' },
        toggle: { 'data-toggle': ctx.idOf(p.target), 'aria-controls': ctx.idOf(p.target) },
        message: { 'data-message': p.message, 'data-tone': p.tone },
      };
      return (
        <button {...look} type={p.action === 'submit' || p.action === 'reset' ? p.action : 'button'} {...actions[p.action]}>
          {content}
        </button>
      );
    },
  }),

  input: defineWidget({
    label: 'Text input',
    category: 'Forms',
    icon: TextCursorInput,
    styles: ['text', 'align', 'box', 'size'],
    parts: { text: '.ui-control', align: '.ui-control', box: '.ui-control' },
    fields: {
      ...inputFields,
      type: { kind: 'choice', label: 'Type', default: 'text', options: { text: 'Text', email: 'Email', password: 'Password', number: 'Number', tel: 'Phone', url: 'Web address', search: 'Search', date: 'Date', time: 'Time' } },
      placeholder: { kind: 'text', label: 'Example text', default: '', max: 120, hint: 'Disappears while typing.' },
      value: { kind: 'text', label: 'Starting value', default: '' },
      help: helpField,
    },
    css: FIELD_CSS,
    render: ({ p, name, ctx }) => {
      // Lets browsers and password managers fill in the right thing.
      const fill = p.type === 'password' ? 'current-password' : ['email', 'tel', 'url'].includes(p.type) ? p.type : undefined;
      return field(
        name,
        p,
        ctx,
        // A new key makes the canvas redraw the input when its type or starting value changes.
        <input key={`${p.type}:${p.value}`} className="ui-control" type={p.type} {...inputProps(name, p)} placeholder={p.placeholder || undefined} defaultValue={p.value || undefined} autoComplete={fill} />,
      );
    },
  }),

  textarea: defineWidget({
    label: 'Text area',
    category: 'Forms',
    icon: TextInitial,
    styles: ['text', 'align', 'box', 'size'],
    parts: { text: '.ui-control', align: '.ui-control', box: '.ui-control' },
    fields: {
      ...inputFields,
      placeholder: { kind: 'text', label: 'Example text', default: '', max: 200, hint: 'Disappears while typing.' },
      rows: { kind: 'number', label: 'Lines', default: 4, min: 2, max: 20 },
      help: helpField,
    },
    needs: ['input'],
    css: `textarea.ui-control { resize: vertical; }
`,
    render: ({ p, name, ctx }) => field(name, p, ctx, <textarea className="ui-control" rows={p.rows} {...inputProps(name, p)} placeholder={p.placeholder || undefined} />),
  }),

  select: defineWidget({
    label: 'Select',
    category: 'Forms',
    icon: ChevronDown,
    styles: ['text', 'align', 'box', 'size'],
    parts: { text: '.ui-control', align: '.ui-control', box: '.ui-control' },
    fields: {
      ...inputFields,
      options: { kind: 'text', label: 'Options, one per line', default: 'Small\nMedium\nLarge', long: true },
      placeholder: { kind: 'text', label: 'First entry', default: 'Please choose', max: 120, hint: 'Shown until something is chosen. Leave empty to start with the first option.' },
      help: helpField,
    },
    needs: ['input'],
    css: `.ui-select { position: relative; }
.ui-select > .ui-control { appearance: none; padding-right: 2.6em; text-overflow: ellipsis; cursor: pointer; }
.ui-select > .ui-svg { position: absolute; top: 50%; right: 0.9em; translate: 0 -50%; color: var(--field-text); pointer-events: none; }
/* The open list is drawn by the system, so it needs plain colours. */
.ui-select option { color: CanvasText; background: Canvas; }
`,
    render: ({ p, name, ctx }) =>
      field(
        name,
        p,
        ctx,
        <div className="ui-select">
          <select className="ui-control" {...inputProps(name, p)}>
            {p.placeholder && <option value="">{p.placeholder}</option>}
            {lines(p.options).map((option, at) => (
              <option key={at}>{option}</option>
            ))}
          </select>
          {icon('chevron-down', '1.1em')}
        </div>,
      ),
  }),

  checkbox: defineWidget({
    label: 'Checkbox',
    category: 'Forms',
    icon: SquareCheck,
    styles: ['text', 'size'],
    fields: { ...inputFields, checked: { kind: 'toggle', label: 'Checked at first', default: false } },
    css: CHECK_CSS,
    render: ({ p, name, ctx }) => (
      <label className="ui-check">
        <input key={`${p.checked}`} className="ui-check-input" type="checkbox" name={p.name || name} required={p.required || undefined} defaultChecked={p.checked} />
        <span {...ctx.edit('label')}>{p.label}</span>
      </label>
    ),
  }),

  // A single radio button. Buttons with the same group name exclude each other.
  radio: defineWidget({
    label: 'Radio button',
    category: 'Forms',
    icon: CircleDot,
    styles: ['text', 'size'],
    fields: {
      label: inputFields.label,
      name: { kind: 'text', label: 'Group name', default: 'choice', max: 60, hint: 'Only one radio button per group name can be chosen, anywhere on the page.' },
      checked: { kind: 'toggle', label: 'Chosen at first', default: false },
    },
    behaviors: () => ['radio'],
    needs: ['checkbox'],
    css: RADIO_CSS,
    render: ({ p, ctx }) => (
      <label className="ui-check">
        <input key={`${p.checked}`} className="ui-check-input" type="radio" name={p.name || 'choice'} value={p.label} defaultChecked={p.checked} />
        <span {...ctx.edit('label')}>{p.label}</span>
      </label>
    ),
  }),

  radioGroup: defineWidget({
    label: 'Radio group',
    category: 'Forms',
    icon: ListChecks,
    styles: ['color', 'fontSize', 'fontWeight', 'letterSpacing', 'box', 'size'],
    fields: {
      label: { ...inputFields.label, label: 'Question' },
      options: { kind: 'text', label: 'Options, one per line', default: 'Morning\nAfternoon\nEvening', long: true },
      chosen: { kind: 'number', label: 'Chosen at first', default: 1, min: 0, max: 60, hint: 'The number of the option, or 0 for none.' },
      inline: { kind: 'toggle', label: 'Next to each other', default: false },
      name: { kind: 'text', label: 'Group name', default: '', max: 60, hint: 'Leave empty for a group of its own.' },
      required: inputFields.required,
    },
    behaviors: () => ['radio'],
    needs: ['radio', 'input'],
    css: `.ui-radio-group > .ui-label { margin-bottom: 0.7em; }
.ui-radio-options { display: flex; flex-direction: column; gap: 0.6em; }
.ui-radio-group:where([data-inline]) .ui-radio-options { flex-flow: row wrap; gap: 0.6em 1.4em; }
`,
    render: ({ p, name, ctx }) => (
      <fieldset className="ui-radio-group ui-wide" data-inline={p.inline || undefined}>
        <legend className="ui-label" {...ctx.edit('label')}>
          {p.label}
        </legend>
        <div className="ui-radio-options">
          {lines(p.options).map((option, at) => (
            <label key={at} className="ui-check">
              <input key={`${at + 1 === p.chosen}`} className="ui-check-input" type="radio" name={p.name || name} value={option} required={p.required || undefined} defaultChecked={at + 1 === p.chosen} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
    ),
  }),

  // A checkbox that looks like, and is announced as, an on/off switch.
  switch: defineWidget({
    label: 'Switch',
    category: 'Forms',
    icon: ToggleRight,
    styles: ['text', 'size'],
    fields: { label: { ...inputFields.label, default: 'Send me updates' }, name: inputFields.name, checked: { kind: 'toggle', label: 'On at first', default: true } },
    needs: ['checkbox'],
    css: `.ui-switch { width: 2.7em; border-radius: 99px; place-content: center start; padding-left: 0.2em; }
.ui-switch::before { width: 0.95em; height: 0.95em; border-radius: 50%; background: color-mix(in srgb, var(--field-text) 65%, var(--field)); clip-path: none; scale: 1; transition: translate var(--speed); }
.ui-switch:checked::before { background: var(--on-primary); translate: 1.2em 0; }
`,
    render: ({ p, name, ctx }) => (
      <label className="ui-check">
        {/* oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a native checkbox reports its own state */}
        <input key={`${p.checked}`} className="ui-check-input ui-switch" type="checkbox" role="switch" name={p.name || name} defaultChecked={p.checked} />
        <span {...ctx.edit('label')}>{p.label}</span>
      </label>
    ),
  }),

  slider: defineWidget({
    label: 'Slider',
    category: 'Forms',
    icon: SlidersHorizontal,
    styles: ['text', 'size'],
    fields: {
      label: inputFields.label,
      name: inputFields.name,
      min: { kind: 'number', label: 'Smallest value', default: 0, min: -100000, max: 100000, step: 'any' },
      max: { kind: 'number', label: 'Largest value', default: 100, min: -100000, max: 100000, step: 'any' },
      step: { kind: 'number', label: 'Step', default: 1, min: 0.01, max: 10000, step: 'any' },
      value: { kind: 'number', label: 'Starting value', default: 40, min: -100000, max: 100000, step: 'any' },
      unit: { kind: 'text', label: 'Unit', default: '', max: 12, hint: 'Shown after the value, for example % or km.' },
    },
    behaviors: () => ['slider'],
    needs: ['input'],
    css: `.ui-slider-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1em; }
.ui-slider-head output { flex: none; font-variant-numeric: tabular-nums; }
.ui-slider { appearance: none; width: 100%; height: 1.6em; background: transparent; cursor: pointer; }
/* Chrome and Safari draw the parts under one name, Firefox under another. */
.ui-slider::-webkit-slider-runnable-track { height: 0.5em; border-radius: 99px; background: color-mix(in srgb, var(--primary) 28%, var(--field)); box-shadow: var(--shadow-field); }
.ui-slider::-moz-range-track { height: 0.5em; border-radius: 99px; background: color-mix(in srgb, var(--primary) 28%, var(--field)); box-shadow: var(--shadow-field); }
.ui-slider::-webkit-slider-thumb { appearance: none; width: 1.4em; height: 1.4em; margin-top: -0.45em; border: max(2px, var(--border-width)) solid var(--on-primary); border-radius: 50%; background: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
.ui-slider::-moz-range-thumb { box-sizing: border-box; width: 1.4em; height: 1.4em; border: max(2px, var(--border-width)) solid var(--on-primary); border-radius: 50%; background: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
`,
    render: ({ p, name, ctx }) => {
      // The browser moves the handle to the nearest step between the ends; the number must match.
      // The tiny extra makes up for fractions, which computers cannot store exactly.
      const last = Math.max(0, Math.floor((p.max - p.min) / p.step + 1e-6));
      const step = Math.min(Math.max(Math.round((p.value - p.min) / p.step + 1e-6), 0), last);
      const value = +(p.min + step * p.step).toFixed(6);
      return (
        <div className="ui-field ui-wide">
          <div className="ui-slider-head">
            <label className="ui-label" htmlFor={`${name}-input`} {...ctx.edit('label')}>
              {p.label}
            </label>
            <output htmlFor={`${name}-input`} data-unit={p.unit || undefined}>
              {`${value}${p.unit}`}
            </output>
          </div>
          <input key={`${p.min}:${p.max}:${p.step}:${value}`} className="ui-slider" type="range" id={`${name}-input`} name={p.name || name} min={p.min} max={p.max} step={p.step} defaultValue={value} />
        </div>
      );
    },
  }),

  file: defineWidget({
    label: 'File upload',
    category: 'Forms',
    icon: FileUp,
    styles: ['text', 'box', 'size'],
    parts: { text: '.ui-control', align: '.ui-control', box: '.ui-control' },
    fields: {
      ...inputFields,
      label: { ...inputFields.label, default: 'Attach a file' },
      accept: { kind: 'choice', label: 'File types', default: 'any', options: { any: 'Any', images: 'Images', documents: 'PDF and Word' } },
      multiple: { kind: 'toggle', label: 'Several files', default: false },
      help: helpField,
    },
    needs: ['input'],
    css: `.ui-file { padding: 0.5em; cursor: pointer; }
.ui-file::file-selector-button {
  margin-right: 0.9em;
  padding: 0.5em 1em;
  font: inherit;
  font-weight: var(--button-weight);
  color: var(--on-accent);
  background: var(--accent);
  border: 0;
  border-radius: var(--radius-sm);
  cursor: pointer;
}
`,
    render: ({ p, name, ctx }) => {
      const accept = { any: undefined, images: 'image/*', documents: '.pdf,.doc,.docx' }[p.accept];
      return field(name, p, ctx, <input className="ui-control ui-file" type="file" {...inputProps(name, p)} accept={accept} multiple={p.multiple || undefined} />);
    },
  }),
};
