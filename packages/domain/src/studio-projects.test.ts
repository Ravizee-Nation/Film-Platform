import { describe, expect, it } from 'vitest';
import { projectDetailSchema } from './directory';
import {
  addMaterial,
  addTeamMember,
  checkProject,
  emptyProjectInput,
  parseStoredProjects,
  PROJECT_LIMITS,
  projectSummaryLine,
  publicProjectOf,
  toggleSeeking,
  type StudioProject,
} from './studio-projects';

const project: StudioProject = {
  id: 'project-1',
  title: 'Night Ferry',
  format: 'Series',
  stage: 'Development',
  location: 'Glasgow',
  logline: 'A ferry crew works the last winter of a route that is about to close.',
  synopsis: 'Six parts.',
  seeking: ['director'],
  team: [{ name: 'Lena Park', role: 'Writer' }],
  materials: [
    { label: 'Series outline', access: 'public' },
    { label: 'Pilot script', access: 'on_request' },
    { label: 'Budget notes', access: 'private' },
  ],
  visibility: 'public',
};

describe('checkProject', () => {
  it('a new project starts private, and needs a title, a logline and the confirmation', () => {
    const input = emptyProjectInput();
    expect(input.visibility).toBe('private');
    const result = checkProject(input);
    expect(result).toEqual({
      ok: false,
      errors: {
        title: 'Give the project a title.',
        logline: 'Add a one-sentence logline.',
        rights: 'Confirm that this project is yours to describe.',
      },
    });
  });

  it('tidies text and drops the confirmation from what is stored', () => {
    const result = checkProject({
      ...emptyProjectInput(),
      title: '  Night   Ferry ',
      logline: ' A crew. ',
      rightsConfirmed: true,
    });
    expect(result.ok && result.value).toMatchObject({ title: 'Night Ferry', logline: 'A crew.' });
    expect(result.ok && 'rightsConfirmed' in result.value).toBe(false);
  });

  it('refuses text over the limits', () => {
    const result = checkProject({
      ...emptyProjectInput(),
      title: 'x'.repeat(PROJECT_LIMITS.title + 1),
      logline: 'x'.repeat(PROJECT_LIMITS.logline + 1),
      synopsis: 'x'.repeat(PROJECT_LIMITS.synopsis + 1),
      rightsConfirmed: true,
    });
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual(['title', 'logline', 'synopsis']);
  });
});

describe('team, materials and seeking', () => {
  it('adds a team member with both fields, refusing duplicates and the limit', () => {
    expect(addTeamMember([], ' Lena  Park ', 'Writer')).toEqual({
      ok: true,
      list: [{ name: 'Lena Park', role: 'Writer' }],
    });
    expect(addTeamMember([], 'Lena', '').ok).toBe(false);
    expect(addTeamMember(project.team, 'Lena Park', 'Writer')).toEqual({
      ok: false,
      error: 'Lena Park is already listed as Writer.',
    });
    const full = Array.from({ length: PROJECT_LIMITS.team }, (_, i) => ({
      name: `P${i}`,
      role: 'x',
    }));
    expect(addTeamMember(full, 'One more', 'x').ok).toBe(false);
  });

  it('a new material is private unless the owner chooses otherwise', () => {
    expect(addMaterial([], 'Pilot script')).toEqual({
      ok: true,
      list: [{ label: 'Pilot script', access: 'private' }],
    });
    expect(addMaterial(project.materials, 'pilot SCRIPT').ok).toBe(false);
    expect(addMaterial([], '  ').ok).toBe(false);
  });

  it('toggles what the project is looking for, up to the limit', () => {
    expect(toggleSeeking(['actor'], 'editor')).toEqual(['actor', 'editor']);
    expect(toggleSeeking(['actor', 'editor'], 'actor')).toEqual(['editor']);
    const full = ['actor', 'editor', 'director', 'composer', 'producer', 'dancer'] as const;
    expect(toggleSeeking([...full], 'screenwriter')).toEqual([...full]);
  });
});

describe('publicProjectOf', () => {
  const owner = { name: 'Lena Park', profileId: null };

  it('a private project has no page at all', () => {
    expect(publicProjectOf({ ...project, visibility: 'private' }, owner, true)).toBeNull();
  });

  it('a members-only project is shown to signed-in members only', () => {
    const members = { ...project, visibility: 'members' as const };
    expect(publicProjectOf(members, owner)).toBeNull();
    expect(publicProjectOf(members, owner, true)?.title).toBe('Night Ferry');
  });

  it('leaves private materials out entirely and matches the public page contract', () => {
    const page = publicProjectOf(project, owner)!;
    expect(page.materials).toEqual([
      { label: 'Series outline', access: 'public' },
      { label: 'Pilot script', access: 'on_request' },
    ]);
    expect(JSON.stringify(page)).not.toContain('Budget notes');
    expect(projectDetailSchema.safeParse(page).success).toBe(true);
  });
});

describe('stored projects', () => {
  it('drops anything that is not a valid project, and duplicates', () => {
    expect(parseStoredProjects('nope')).toEqual([]);
    expect(
      parseStoredProjects([
        project,
        { ...project },
        { id: 'x' },
        { ...project, id: 'project-2', visibility: 'everyone' },
      ]),
    ).toEqual([project]);
  });

  it('summarises visibility and how many materials are named', () => {
    expect(projectSummaryLine(project)).toBe('Public · 2 of 3 materials named on the page');
    expect(projectSummaryLine({ ...project, materials: [], visibility: 'private' })).toBe(
      'Only me · no materials listed',
    );
  });
});
