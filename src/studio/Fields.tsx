/*
 * What: the inputs for a widget's own properties: texts, numbers, choices, addresses, icons,
 *       links to other widgets, and lists.
 * Why:  every widget describes its properties as "fields", so one set of inputs serves all.
 * How:  Field picks the input that fits the field's kind. Nothing is passed on that a saved
 *       project could not hold; addresses that will be left out are marked at once.
 * Connected files: studio/Inspector.tsx (shows the fields), model/schema.ts (describes them),
 *       studio/files.ts (reads images), lib/url.ts (address rules).
 * Imports:
 *   - lucide icons: buttons of lists and images
 *   - useId, useState, ReactNode: element ids, messages and content
 *   - URL_RULES, safeUrl: which addresses are allowed
 *   - schema functions: limits and checks for values
 *   - flatten: all widgets on the page, for links to another widget
 *   - types: values, items and widgets
 *   - ICONS, icon: the icons to choose from
 *   - WIDGETS: names of widgets
 *   - readImage: reads and shrinks an image
 *   - excerpt: a few words from a widget
 *   - shared controls
 */
import { ArrowDown, ArrowUp, ImageUp, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { safeUrl, URL_RULES } from '../lib/url.ts';
import { defaults, isShown, isWhole, MAX_ITEMS, maxLength, readValue, type Field as FieldType, type Fields } from '../model/schema.ts';
import { flatten } from '../model/tree.ts';
import type { Item, Props, PropValue, WidgetNode } from '../model/types.ts';
import { ICONS, icon } from '../widgets/icons.tsx';
import { WIDGETS } from '../widgets/index.ts';
import { readImage } from './files.ts';
import { excerpt } from './Layers.tsx';
import { Choice, IconButton, NumberInput, Switch } from './ui.tsx';

/** What every input needs. */
interface InputProps<T> {
  id: string;
  value: T;
  onChange(value: T): void;
  /** The id of the help text, for screen readers. */
  describedBy?: string;
}

/** The input for a web address. Images can also be uploaded. */
function UrlInput({ id, value, onChange, describedBy, field }: InputProps<string> & { field: FieldType & { kind: 'url' } }) {
  const [problem, setProblem] = useState('');
  const stored = value.startsWith('data:');
  // Such an address is left out of the page, so say it right here.
  const refused = value.trim() !== '' && !safeUrl(value, field.use) ? URL_RULES[field.use] : '';
  const message = problem || refused;

  /** Reads the chosen image file into the project. */
  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const image = await readImage(file);
      readValue(field, image);
      setProblem('');
      onChange(image);
    } catch (error) {
      const reason = (error as Error).message;
      setProblem(reason === 'is too long' ? 'This image is too large to be stored in the page. Put it online and paste its address instead.' : reason);
    }
  };

  return (
    <>
      <div className="flex gap-1.5">
        {stored ? (
          // The text of a stored image is thousands of letters long and means nothing to a reader.
          <p className="input flex items-center justify-between gap-2 pr-1!">
            {`Uploaded image, ${Math.round((value.length * 0.75) / 1024)} KB`}
            <IconButton id={id} icon={Trash2} label="Remove the uploaded image" className="size-6!" onClick={() => onChange('')} />
          </p>
        ) : (
          <input
            id={id}
            type="text"
            inputMode="url"
            className="input"
            placeholder={field.use === 'link' ? 'https:// or #section' : 'https://'}
            maxLength={maxLength(field)}
            value={value}
            aria-invalid={message !== ''}
            aria-describedby={message ? `${id}-problem` : describedBy}
            onChange={(event) => {
              setProblem('');
              onChange(event.target.value);
            }}
          />
        )}
        {field.use === 'image' && (
          <label className="relative grid size-8 flex-none place-items-center rounded-md border border-edge hover:bg-wash" title="Upload an image">
            <ImageUp size={16} aria-hidden="true" />
            {/* Invisible, but on top of the icon, so it takes the click and the focus. */}
            <input
              type="file"
              accept="image/*"
              aria-label="Upload an image"
              className="absolute inset-0 cursor-pointer rounded-md text-[0] opacity-0 focus-visible:opacity-100 file:hidden"
              onChange={(event) => {
                void upload(event.target.files?.[0]);
                // Choosing the same file again must count as a change.
                event.target.value = '';
              }}
            />
          </label>
        )}
      </div>
      {message && (
        <p id={`${id}-problem`} role="status" className="mt-1.5 rounded-md bg-sand px-2 py-1.5 text-xs text-rust">
          {problem ? message : `This address will be left out. ${message}`}
        </p>
      )}
    </>
  );
}

/** Lets the user pick an icon from a grid. */
function IconInput({ id, value, onChange, label }: InputProps<string> & { label: string }) {
  return (
    <details>
      <summary id={id} aria-label={`${label}: ${value || 'none'}`} className="input flex items-center gap-2 text-[13px]">
        {icon(value, 16)}
        {value || 'No icon'}
      </summary>
      <div role="radiogroup" aria-label={label} className="mt-1.5 grid max-h-44 grid-cols-8 gap-0.5 overflow-y-auto rounded-md border border-line p-1">
        {['', ...Object.keys(ICONS)].map((name) => (
          <label key={name} title={name || 'No icon'} className="relative grid aspect-square place-items-center rounded hover:bg-wash has-checked:bg-sky has-checked:text-cobalt">
            <input type="radio" name={id} aria-label={name || 'No icon'} className="absolute inset-0 cursor-pointer appearance-none rounded" checked={value === name} onChange={() => onChange(name)} />
            {icon(name, 17) ?? <span className="text-[10px]">None</span>}
          </label>
        ))}
      </div>
    </details>
  );
}

/** Lets the user pick another widget on the page, for example the dialog that a button opens. */
function TargetInput({ id, value, onChange, describedBy, field, root, self }: InputProps<string> & { field: FieldType & { kind: 'target' }; root: WidgetNode; self: string }) {
  // Tabs and accordion items show and hide by themselves, so only addable widgets are offered.
  // Dialogs have an action of their own, "Open a dialog".
  const choices = flatten(root).filter((node) => node.id !== self && (field.of === 'dialog' ? node.type === 'dialog' : node.type !== 'dialog' && WIDGETS[node.type].category));
  if (choices.length === 0) return <p className="text-xs text-mid">{field.of === 'dialog' ? 'This page has no dialog yet. Add one from Add → Feedback, then choose it here.' : 'This page has no other widget yet.'}</p>;
  return (
    <select id={id} className="input" value={choices.some((node) => node.id === value) ? value : ''} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)}>
      <option value="">Choose…</option>
      {choices.map((node) => (
        <option key={node.id} value={node.id}>
          {[WIDGETS[node.type].label, excerpt(node)].filter(Boolean).join(': ')}
        </option>
      ))}
    </select>
  );
}

/** Edits a repeating list, for example the links of a navbar. */
function ItemsInput({ value, onChange, field, root, self }: { value: Item[]; onChange(value: Item[]): void; field: FieldType & { kind: 'items' }; root: WidgetNode; self: string }) {
  /** Puts an entry one place up or down. */
  const move = (at: number, to: number) => onChange(value.toSpliced(at, 1).toSpliced(to, 0, value[at]));
  return (
    <div className="space-y-1.5">
      {value.map((item, at) => {
        const name = `${field.noun} ${at + 1}`;
        return (
          // Entries have no id of their own; their place in the list identifies them.
          <details key={at} className="group rounded-md border border-line">
            <summary className="flex h-8 items-center rounded-md pl-2.5 text-[13px] hover:bg-wash">
              <span className="min-w-0 flex-1 truncate">{String(Object.values(item)[0]) || name}</span>
              <IconButton icon={ArrowUp} label={`Move ${name} up`} className="size-7!" disabled={at === 0} onClick={() => move(at, at - 1)} />
              <IconButton icon={ArrowDown} label={`Move ${name} down`} className="size-7!" disabled={at === value.length - 1} onClick={() => move(at, at + 1)} />
              <IconButton icon={Trash2} label={`Remove ${name}`} className="size-7!" onClick={() => onChange(value.toSpliced(at, 1))} />
            </summary>
            <div className="border-t border-line p-2.5">
              <FieldList fields={field.fields} values={item} root={root} self={self} onChange={(key, part) => onChange(value.with(at, { ...item, [key]: part as string }))} />
            </div>
          </details>
        );
      })}
      <button
        type="button"
        disabled={value.length >= MAX_ITEMS}
        onClick={() => onChange([...value, defaults(field.fields) as Item])}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-edge text-[13px] font-medium hover:bg-wash disabled:text-mid"
      >
        <Plus size={15} aria-hidden="true" />
        Add {field.noun}
      </button>
    </div>
  );
}

/** One property with its label, its input and its help text. */
function Field({ field, value, onChange, root, self }: { field: FieldType; value: PropValue; onChange(value: PropValue): void; root: WidgetNode; self: string }) {
  const id = useId();
  const describedBy = field.hint ? `${id}-hint` : undefined;
  const hint = field.hint && (
    <p id={describedBy} className="mt-1 text-xs leading-snug text-mid">
      {field.hint}
    </p>
  );
  if (field.kind === 'toggle') {
    return (
      <div>
        <Switch label={field.label} checked={value as boolean} describedBy={describedBy} onChange={onChange} />
        {hint}
      </div>
    );
  }

  let input: ReactNode;
  switch (field.kind) {
    case 'text':
      input = field.long ? (
        <textarea id={id} rows={3} maxLength={maxLength(field)} className="input h-auto! max-h-72 resize-y py-1.5 leading-snug field-sizing-content" value={value as string} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input id={id} type="text" maxLength={maxLength(field)} className="input" value={value as string} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      );
      break;
    case 'number':
      input = (
        <div className="flex items-center gap-2.5">
          {/* A slider only helps when its range is small enough to aim in. */}
          {field.max - field.min <= 2000 && (
            <input type="range" aria-label={field.label} className="min-w-0 flex-1 accent-cobalt" min={field.min} max={field.max} step={field.step ?? 1} value={value as number} onChange={(event) => onChange(event.target.valueAsNumber)} />
          )}
          <NumberInput id={id} aria-describedby={describedBy} style={field.max - field.min <= 2000 ? { width: 72 } : undefined} whole={isWhole(field)} step={field.step} min={field.min} max={field.max} value={value as number} onChange={(number) => number !== undefined && onChange(number)} />
          {field.unit && <span className="w-4 flex-none text-xs text-mid">{field.unit}</span>}
        </div>
      );
      break;
    case 'choice':
      input = <Choice id={id} label={field.label} options={field.options} value={value as string} onChange={onChange} />;
      break;
    case 'url':
      input = <UrlInput id={id} describedBy={describedBy} field={field} value={value as string} onChange={onChange} />;
      break;
    case 'icon':
      input = <IconInput id={id} label={field.label} value={value as string} onChange={onChange} />;
      break;
    case 'target':
      input = <TargetInput id={id} describedBy={describedBy} field={field} value={value as string} onChange={onChange} root={root} self={self} />;
      break;
    case 'items':
      input = <ItemsInput field={field} value={value as Item[]} onChange={onChange} root={root} self={self} />;
  }
  // Groups of buttons carry the name themselves; a <label> belongs to exactly one input.
  const group = field.kind === 'choice' || field.kind === 'icon' || field.kind === 'items';
  const Name = group ? 'p' : 'label';
  return (
    <div role={field.kind === 'items' ? 'group' : undefined} aria-label={field.kind === 'items' ? field.label : undefined}>
      <Name htmlFor={group ? undefined : id} className="mb-1.5 block text-[13px] font-medium">
        {field.label}
      </Name>
      {input}
      {hint}
    </div>
  );
}

/** All fields that apply now, below each other. */
export function FieldList({ fields, values, onChange, root, self }: { fields: Fields; values: Props; onChange(key: string, value: PropValue): void; root: WidgetNode; self: string }) {
  return (
    <div className="space-y-4">
      {Object.entries(fields)
        .filter(([, field]) => isShown(field, values))
        .map(([key, field]) => (
          <Field key={key} field={field} value={values[key]} root={root} self={self} onChange={(value) => onChange(key, value)} />
        ))}
    </div>
  );
}
