/*
 * What: tests of saving, loading and checking projects.
 * Why:  saved data can be damaged and project files can be hostile; neither may cost work.
 * How:  feeds good and bad text to parseProject, and uses a small stand-in for localStorage.
 * Connected files: model/parse.ts, model/storage.ts.
 * Imports:
 *   - vitest: test functions
 *   - parse, storage, store and tree functions under test
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_FILE_SIZE, parseProject, serializeProject } from './parse.ts';
import { BACKUP_KEY, loadProject, SAVE_KEY, saveProject } from './storage.ts';
import { emptyProject } from './store.ts';
import { make, MAX_DEPTH, MAX_NODES } from './tree.ts';
import type { Project, WidgetNode } from './types.ts';

/** A project with these widgets on the page. */
const projectWith = (...children: WidgetNode[]): Project => {
  const project = emptyProject();
  return { ...project, root: { ...project.root, children } };
};
/** The error message for a project after `change` damaged it. */
const errorAfter = (change: (raw: any) => void) => {
  const raw = JSON.parse(serializeProject(projectWith(make(['heading']), make(['tabs']))));
  change(raw);
  const result = parseProject(JSON.stringify(raw));
  return result.ok ? null : result.error;
};

describe('parseProject', () => {
  it('returns the same project that was saved', () => {
    const heading = { ...make(['heading', { text: 'Hi </script> “ü” 🎉' }]), styles: { mobile: { fontSize: 20, hide: true }, desktop: { color: '#aabbcc' } } };
    const project = projectWith(heading, make(['tabs']));
    expect(parseProject(serializeProject(project))).toEqual({ ok: true, project });
  });

  it('rejects text that is not a project', () => {
    for (const text of ['', '{', 'null', '[]', '42', '"x"', '{}']) expect(parseProject(text).ok).toBe(false);
  });

  it('rejects other versions', () => {
    expect(errorAfter((raw) => (raw.version = 0))).toMatch(/older/);
    expect(errorAfter((raw) => (raw.version = 2))).toMatch(/newer/);
    expect(errorAfter((raw) => delete raw.version)).toMatch(/version/);
    expect(errorAfter((raw) => (raw.version = '1'))).toMatch(/version/);
  });

  it('rejects unknown themes and widgets, also names that every object has', () => {
    expect(errorAfter((raw) => (raw.theme = 'nope'))).toMatch(/theme/);
    expect(errorAfter((raw) => (raw.theme = 'constructor'))).toMatch(/theme/);
    expect(errorAfter((raw) => (raw.root.children[0].type = 'script'))).toMatch(/unknown widget/);
    expect(errorAfter((raw) => (raw.root.children[0].type = 'toString'))).toMatch(/unknown widget/);
  });

  it('rejects wrong property values', () => {
    expect(errorAfter((raw) => (raw.root.children[0].props.text = { html: '<b>' }))).toMatch(/must be text/);
    expect(errorAfter((raw) => (raw.root.children[0].props.text = 'x'.repeat(100_000)))).toMatch(/too long/);
    expect(errorAfter((raw) => (raw.root.children[0].props.level = '9'))).toMatch(/unknown value/);
    expect(errorAfter((raw) => (raw.root.children[0].props = null))).toMatch(/properties/);
  });

  it('takes fractions only where they make sense', () => {
    const withValue = (type: 'spacer' | 'slider', props: object) => {
      const widget = make([type]);
      return parseProject(serializeProject(projectWith({ ...widget, props: { ...widget.props, ...props } })));
    };
    expect(withValue('spacer', { height: 40.5 })).toMatchObject({ ok: false, error: expect.stringMatching(/whole number/) });
    expect(withValue('slider', { value: 40.5 }).ok).toBe(true);
    // JSON has no NaN; it arrives as null.
    expect(withValue('slider', { value: Number.NaN }).ok).toBe(false);
  });

  it('rejects styles that could carry CSS', () => {
    const style = (key: string, value: unknown) => errorAfter((raw) => (raw.root.children[0].styles = { desktop: { [key]: value } }));
    expect(style('color', 'red;} body{display:none')).toMatch(/color/);
    expect(style('color', 'url(https://evil.test)')).toMatch(/color/);
    expect(style('fontSize', '20px')).toMatch(/fontSize/);
    expect(style('fontSize', 1e9)).toMatch(/fontSize/);
    expect(style('shadow', 'constructor')).toMatch(/shadow/);
    expect(style('hide', 'yes')).toMatch(/hide/);
    expect(style('color', '#12ab9F')).toBeNull();
  });

  it('drops unknown keys instead of keeping them', () => {
    const text = serializeProject(projectWith(make(['heading']))).replace('"text":', '"__proto__":{"evil":1},"onclick":"x","text":');
    const result = parseProject(text);
    expect(result.ok && Object.keys(result.project.root.children[0].props).toSorted()).toEqual(['anchor', 'enter', 'hover', 'level', 'startHidden', 'text']);
    expect(({} as { evil?: number }).evil).toBeUndefined();
  });

  it('rejects bad ids, bad nesting and a missing page', () => {
    expect(errorAfter((raw) => (raw.root.children[0].id = raw.root.children[1].id))).toMatch(/id/);
    expect(errorAfter((raw) => (raw.root.children[0].id = '"><script>'))).toMatch(/id/);
    expect(errorAfter((raw) => raw.root.children[1].children.push({ ...raw.root.children[0], id: 'x1' }))).toMatch(/cannot be inside/);
    expect(errorAfter((raw) => (raw.root = { ...raw.root.children[0], children: [] }))).toMatch(/page/);
    expect(errorAfter((raw) => raw.root.children.push({ ...raw.root, id: 'x2', children: [] }))).toMatch(/cannot be inside/);
  });

  it('opens a project that was too large for the browser storage', () => {
    // Full storage is the moment when people are told to save a file, so that file must open.
    const src = `data:image/webp;base64,${'A'.repeat(1_400_000)}`;
    const project = projectWith(...Array.from({ length: 8 }, () => make(['image', { src }])));
    expect(parseProject(serializeProject(project)).ok).toBe(true);
  });

  it('rejects files that are too deep, too full or too big', () => {
    let deep = make(['stack']);
    for (let level = 0; level < MAX_DEPTH; level++) deep = { ...make(['stack']), children: [deep] };
    expect(parseProject(serializeProject(projectWith(deep)))).toMatchObject({ ok: false, error: expect.stringMatching(/levels/) });
    const many = Array.from({ length: MAX_NODES }, () => make(['heading']));
    expect(parseProject(serializeProject(projectWith(...many)))).toMatchObject({ ok: false, error: expect.stringMatching(/more than/) });
    expect(parseProject(' '.repeat(MAX_FILE_SIZE + 1))).toMatchObject({ ok: false, error: expect.stringMatching(/50 MB/) });
    expect(parseProject('['.repeat(200_000)).ok).toBe(false);
  });
});

describe('auto-save', () => {
  /** A stand-in for localStorage that can run out of room. */
  let stored: Map<string, string>;
  let room: number;
  beforeEach(() => {
    stored = new Map();
    room = Infinity;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (value.length > room) throw new DOMException('full', 'QuotaExceededError');
        stored.set(key, value);
      },
    });
  });

  it('saves with a version and loads it again', () => {
    const project = projectWith(make(['heading']));
    expect(saveProject(project)).toBeUndefined();
    expect(JSON.parse(stored.get(SAVE_KEY)!).version).toBe(1);
    expect(loadProject()).toEqual({ project, canSave: true });
  });

  it('starts clean without a message on the first visit', () => {
    expect(loadProject()).toEqual({ project: null, canSave: true });
  });

  it('backs up damaged and old data, starts clean and says so', () => {
    for (const text of ['{"version":1,"na', '{"version":0,"name":"Old"}']) {
      stored.set(SAVE_KEY, text);
      const loaded = loadProject();
      expect(loaded.project).toBeNull();
      expect(loaded.canSave).toBe(true);
      expect(loaded.problem).toContain(BACKUP_KEY);
      expect(stored.get(BACKUP_KEY)).toBe(text);
    }
  });

  it('turns auto-save off when the damaged copy cannot be backed up', () => {
    stored.set(SAVE_KEY, 'damaged');
    room = 0;
    expect(loadProject()).toMatchObject({ project: null, canSave: false, problem: expect.stringMatching(/auto-save is off/) });
    expect(stored.get(SAVE_KEY)).toBe('damaged');
  });

  it('reports full storage and keeps the last good copy', () => {
    const first = projectWith(make(['heading']));
    saveProject(first);
    room = 10;
    expect(saveProject(projectWith())).toMatch(/full/);
    expect(loadProject().project).toEqual(first);
  });

  it('works when the browser blocks storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadProject()).toMatchObject({ project: null, canSave: false, problem: expect.stringMatching(/blocks/) });
  });
});
