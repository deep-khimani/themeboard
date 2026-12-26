/*
 * What: checks of the starter layouts.
 * Why:  they are the first thing people see, and an example with a dead link teaches bad habits.
 * How:  builds each one and looks at its widgets, the way a saved project is checked.
 * Connected files: starters/index.ts.
 * Imports:
 *   - vitest: test functions
 *   - findDropped: what an export would leave out
 *   - parseProject, serializeProject, emptyProject, flatten: projects and their widgets
 *   - describePage: the element ids of a page
 *   - STARTERS, buildStarter: the code under test
 */
import { describe, expect, it } from 'vitest';
import { findDropped } from '../export/dropped.ts';
import { parseProject, serializeProject } from '../model/parse.ts';
import { emptyProject } from '../model/store.ts';
import { flatten } from '../model/tree.ts';
import { describePage } from '../widgets/render.tsx';
import { buildStarter, STARTERS } from './index.ts';

describe.each(STARTERS.map((starter) => [starter.name, starter] as const))('%s', (_name, starter) => {
  const root = buildStarter(starter);
  const nodes = flatten(root);

  it('is a valid project', () => {
    const project = { ...emptyProject(), root };
    expect(parseProject(serializeProject(project))).toEqual({ ok: true, project });
  });

  it('has a title, a description and one main heading', () => {
    expect(root.props.title && root.props.description).toBeTruthy();
    expect(nodes.filter(({ type, props }) => type === 'heading' && props.level === '1')).toHaveLength(1);
  });

  it('has no dead links and nothing that is left out', () => {
    const sections = new Set(['', ...describePage(root).ids.values()]);
    const links = [...JSON.stringify(root).matchAll(/"(?:href|brandHref|buttonHref)":"#([^"]*)"/g)].map(([, name]) => name);
    expect(links.length).toBeGreaterThan(0);
    for (const name of links) expect(sections, `#${name}`).toContain(name);
    expect(findDropped(nodes)).toEqual([]);
  });
});
