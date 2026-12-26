/*
 * What: the description of a widget's editable properties ("fields").
 * Why:  one description gives the default values, the inspector's inputs, the TypeScript types
 *       and the checks for imported files, so these can never disagree.
 * How:  each field has a kind (text, number, choice, ...). readValue() checks a value against it.
 * Connected files: widgets/*.tsx (declare fields), model/parse.ts (checks files with readValue),
 *       studio/Fields.tsx (draws the inputs).
 * Imports:
 *   - UrlUse: what an address field is for
 *   - ICONS: the icons a user can choose from
 *   - Item, PropValue, Props: types of stored values
 */
import type { UrlUse } from '../lib/url.ts';
import { ICONS } from '../widgets/icons.tsx';
import type { Item, PropValue, Props } from './types.ts';

/** Parts that every field has. */
interface BaseField {
  label: string;
  /** Extra help under the input. */
  hint?: string;
  /** Show the field only when another property has one of these values. */
  when?: Readonly<Record<string, readonly PropValue[]>>;
  /** Fields appear in the inspector's Content tab, unless they are about interactions. */
  tab?: 'interactions';
}

/** One editable property. `kind` decides the input, the stored type and the check. */
export type Field = BaseField &
  (
    | { kind: 'text'; default: string; long?: boolean; max?: number }
    // Whole numbers only, unless `step` is a fraction or "any".
    | { kind: 'number'; default: number; min: number; max: number; step?: number | 'any'; unit?: string }
    | { kind: 'toggle'; default: boolean }
    | { kind: 'choice'; default: string; options: Readonly<Record<string, string>> }
    | { kind: 'url'; default: string; use: UrlUse }
    | { kind: 'icon'; default: string }
    | { kind: 'target'; default: ''; of: 'dialog' | 'any' }
    | { kind: 'items'; default: readonly Item[]; noun: string; fields: Fields }
  );
export type Fields = { readonly [key: string]: Field };

/** The TypeScript type of the value that belongs to a field. */
type ValueOf<F> = F extends { kind: 'number' }
  ? number
  : F extends { kind: 'toggle' }
    ? boolean
    : F extends { kind: 'choice'; options: infer O }
      ? keyof O & string
      : F extends { kind: 'items'; fields: infer Inner }
        ? { [K in keyof Inner]: ValueOf<Inner[K]> }[]
        : string;
export type PropsOf<F> = { [K in keyof F]: ValueOf<F[K]> };

/** The most entries a repeating list may have. */
export const MAX_ITEMS = 60;

/** The longest text a field may hold. Images can be stored inside the project, so they get more. */
export function maxLength(field: Field): number {
  if (field.kind === 'url') return field.use === 'image' ? 1_500_000 : 2_000;
  if (field.kind === 'text') return field.max ?? (field.long ? 10_000 : 300);
  return 60;
}

/** Whether a number field takes only whole numbers. */
export function isWhole(field: { step?: number | 'any' }): boolean {
  return Number.isInteger(field.step ?? 1);
}

/** The starting values of a set of fields. */
export function defaults(fields: Fields): Props {
  return Object.fromEntries(
    Object.entries(fields).map(([key, field]) => [
      key,
      // Lists are copied, so that two widgets never share one.
      field.kind === 'items' ? field.default.map((item) => ({ ...item })) : field.default,
    ]),
  );
}

/** Whether a field applies, given the widget's other values (see `when`). */
export function isShown(field: Field, props: Props): boolean {
  return Object.entries(field.when ?? {}).every(([key, values]) => values.includes(props[key]));
}

/** Checks one stored value against its field. Returns a safe copy, or throws with the reason. */
export function readValue(field: Field, value: unknown): PropValue {
  // A missing value is fine: the widget may have gained this property after the file was saved.
  if (value === undefined) return defaults({ field }).field;
  switch (field.kind) {
    case 'number':
      if (typeof value !== 'number' || !(value >= field.min && value <= field.max)) {
        throw new Error(`must be a number from ${field.min} to ${field.max}`);
      }
      if (isWhole(field) && !Number.isInteger(value)) throw new Error('must be a whole number');
      return value;
    case 'toggle':
      if (typeof value !== 'boolean') throw new Error('must be true or false');
      return value;
    case 'items':
      if (!Array.isArray(value) || value.length > MAX_ITEMS) {
        throw new Error(`must be a list of at most ${MAX_ITEMS} entries`);
      }
      return value.map((item) => readProps(field.fields, item) as Item);
    default:
      if (typeof value !== 'string') throw new Error('must be text');
      if (value.length > maxLength(field)) throw new Error('is too long');
      if (field.kind === 'choice' && !Object.hasOwn(field.options, value)) {
        throw new Error('has an unknown value');
      }
      if (field.kind === 'icon' && value !== '' && !Object.hasOwn(ICONS, value)) {
        throw new Error('names an unknown icon');
      }
      return value;
  }
}

/** Checks a set of values. Only known keys are copied over, so nothing unexpected gets in. */
export function readProps(fields: Fields, value: unknown): Props {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('properties are missing');
  }
  const result: Props = {};
  for (const [key, field] of Object.entries(fields)) {
    try {
      result[key] = readValue(field, Object.hasOwn(value, key) ? value[key as keyof typeof value] : undefined);
    } catch (error) {
      throw new Error(`“${field.label}” ${(error as Error).message}`, { cause: error });
    }
  }
  return result;
}
