import { z } from 'zod';
import {
  disciplineKeySchema,
  projectStageSchema,
  type DisciplineKey,
  type ProjectDetail,
} from './directory';

/**
 * A member's own projects in Creator Studio: what the project is, who is on it, what
 * it is looking for and which materials exist. Pure rules shared by web and mobile.
 * A project is private until its owner chooses otherwise, and a material is never
 * shown: at most its name and how it is shared.
 */

export const projectFormats = [
  'Feature film',
  'Short film',
  'Series',
  'Documentary',
  'Animation',
  'Album',
  'Stage production',
  'Other',
] as const;
export const projectFormatSchema = z.enum(projectFormats);
export type ProjectFormat = (typeof projectFormats)[number];
export const projectStages = projectStageSchema.options;

export const projectVisibilityLevels = [
  { key: 'private', label: 'Only me', description: 'Nobody else can see this project.' },
  { key: 'members', label: 'Members', description: 'Signed-in members can see the project page.' },
  { key: 'public', label: 'Public', description: 'Anyone can see the project page.' },
] as const;
export const projectVisibilitySchema = z.enum(['private', 'members', 'public']);
export type ProjectVisibility = z.infer<typeof projectVisibilitySchema>;
export const projectVisibilityLabel = (key: ProjectVisibility) =>
  projectVisibilityLevels.find((level) => level.key === key)!.label;

export const materialAccessLevels = [
  { key: 'private', label: 'Only me', description: 'Not mentioned on the project page.' },
  {
    key: 'on_request',
    label: 'On request',
    description: 'Named on the project page. You decide each request to open it.',
  },
  { key: 'public', label: 'Public', description: 'Named on the project page as public.' },
] as const;
export const materialAccessSchema = z.enum(['private', 'on_request', 'public']);
export type MaterialAccess = z.infer<typeof materialAccessSchema>;
export const materialAccessLabel = (key: MaterialAccess) =>
  materialAccessLevels.find((level) => level.key === key)!.label;

export const PROJECT_LIMITS = {
  projects: 10,
  title: 80,
  location: 60,
  logline: 200,
  synopsis: 600,
  seeking: 6,
  team: 12,
  memberName: 80,
  memberRole: 60,
  materials: 10,
  materialLabel: 80,
} as const;

export const studioProjectSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(PROJECT_LIMITS.title),
  format: projectFormatSchema,
  stage: projectStageSchema,
  /** City level only. */
  location: z.string().max(PROJECT_LIMITS.location),
  logline: z.string().min(1).max(PROJECT_LIMITS.logline),
  synopsis: z.string().max(PROJECT_LIMITS.synopsis),
  seeking: z.array(disciplineKeySchema).max(PROJECT_LIMITS.seeking),
  team: z
    .array(
      z.object({
        name: z.string().min(1).max(PROJECT_LIMITS.memberName),
        role: z.string().min(1).max(PROJECT_LIMITS.memberRole),
      }),
    )
    .max(PROJECT_LIMITS.team),
  materials: z
    .array(
      z.object({
        label: z.string().min(1).max(PROJECT_LIMITS.materialLabel),
        access: materialAccessSchema,
      }),
    )
    .max(PROJECT_LIMITS.materials),
  visibility: projectVisibilitySchema,
});
export type StudioProject = z.infer<typeof studioProjectSchema>;

export type ProjectInput = Omit<StudioProject, 'id'> & {
  /** The member confirms the project is theirs to describe. */
  rightsConfirmed: boolean;
};

export function emptyProjectInput(): ProjectInput {
  return {
    title: '',
    format: 'Feature film',
    stage: 'Development',
    location: '',
    logline: '',
    synopsis: '',
    seeking: [],
    team: [],
    materials: [],
    // Private until the owner chooses otherwise.
    visibility: 'private',
    rightsConfirmed: false,
  };
}

const clean = (text: string) => text.trim().replace(/\s+/g, ' ');

export type ProjectCheck =
  { ok: true; value: Omit<StudioProject, 'id'> } | { ok: false; errors: Record<string, string> };

export function checkProject(input: ProjectInput): ProjectCheck {
  const errors: Record<string, string> = {};
  const title = clean(input.title);
  if (title === '') errors.title = 'Give the project a title.';
  else if (title.length > PROJECT_LIMITS.title) {
    errors.title = `Keep the title to ${PROJECT_LIMITS.title} characters.`;
  }
  const logline = clean(input.logline);
  if (logline === '') errors.logline = 'Add a one-sentence logline.';
  else if (logline.length > PROJECT_LIMITS.logline) {
    errors.logline = `Keep the logline to ${PROJECT_LIMITS.logline} characters.`;
  }
  const synopsis = input.synopsis.trim();
  if (synopsis.length > PROJECT_LIMITS.synopsis) {
    errors.synopsis = `Keep this to ${PROJECT_LIMITS.synopsis} characters.`;
  }
  const location = clean(input.location);
  if (location.length > PROJECT_LIMITS.location) {
    errors.location = `Keep this to ${PROJECT_LIMITS.location} characters.`;
  }
  if (!input.rightsConfirmed) {
    errors.rights = 'Confirm that this project is yours to describe.';
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const { rightsConfirmed: _confirmed, ...rest } = input;
  return { ok: true, value: { ...rest, title, logline, synopsis, location } };
}

export type RowResult<T> = { ok: true; list: T[] } | { ok: false; error: string };

/** Adds someone to the team: both fields needed, no exact duplicates, within the limit. */
export function addTeamMember(
  team: StudioProject['team'],
  name: string,
  role: string,
): RowResult<StudioProject['team'][number]> {
  const entry = { name: clean(name), role: clean(role) };
  if (entry.name === '' || entry.role === '') {
    return { ok: false, error: 'Add a name and their role on the project.' };
  }
  if (
    entry.name.length > PROJECT_LIMITS.memberName ||
    entry.role.length > PROJECT_LIMITS.memberRole
  ) {
    return { ok: false, error: 'That name or role is too long.' };
  }
  if (team.some((member) => member.name === entry.name && member.role === entry.role)) {
    return { ok: false, error: `${entry.name} is already listed as ${entry.role}.` };
  }
  if (team.length >= PROJECT_LIMITS.team) {
    return { ok: false, error: `You can list up to ${PROJECT_LIMITS.team} people.` };
  }
  return { ok: true, list: [...team, entry] };
}

/** Adds a material by name. New materials are private until the owner chooses otherwise. */
export function addMaterial(
  materials: StudioProject['materials'],
  label: string,
  access: MaterialAccess = 'private',
): RowResult<StudioProject['materials'][number]> {
  const name = clean(label);
  if (name === '') return { ok: false, error: 'Name the material, for example "Pilot script".' };
  if (name.length > PROJECT_LIMITS.materialLabel) {
    return { ok: false, error: `Keep the name to ${PROJECT_LIMITS.materialLabel} characters.` };
  }
  if (materials.some((material) => material.label.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: `"${name}" is already listed.` };
  }
  if (materials.length >= PROJECT_LIMITS.materials) {
    return { ok: false, error: `You can list up to ${PROJECT_LIMITS.materials} materials.` };
  }
  return { ok: true, list: [...materials, { label: name, access }] };
}

export function toggleSeeking(seeking: DisciplineKey[], key: DisciplineKey): DisciplineKey[] {
  if (seeking.includes(key)) return seeking.filter((existing) => existing !== key);
  return seeking.length >= PROJECT_LIMITS.seeking ? seeking : [...seeking, key];
}

/**
 * The project page exactly as a visitor would receive it, or null while the project
 * is private. Materials marked "Only me" are left out entirely: a visitor cannot tell
 * they exist. `signedIn` decides whether a members-only project is shown.
 */
export function publicProjectOf(
  project: StudioProject,
  owner: { name: string; profileId: string | null },
  signedIn = false,
): ProjectDetail | null {
  if (project.visibility === 'private') return null;
  if (project.visibility === 'members' && !signedIn) return null;
  return {
    type: 'project',
    id: project.id,
    title: project.title,
    format: project.format,
    stage: project.stage,
    logline: project.logline,
    ownerName: owner.name,
    location: project.location,
    seeking: project.seeking,
    synthetic: false,
    owner: { type: 'person', id: owner.profileId, name: owner.name },
    synopsis: project.synopsis,
    team: project.team.map((member) => ({ ...member, profileId: null })),
    materials: project.materials.flatMap((material) =>
      material.access === 'private' ? [] : [{ label: material.label, access: material.access }],
    ),
    listings: [],
  };
}

/** Reads stored projects defensively: anything that is not a valid project is dropped. */
export function parseStoredProjects(value: unknown): StudioProject[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const projects: StudioProject[] = [];
  for (const entry of value) {
    const parsed = studioProjectSchema.safeParse(entry);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    projects.push(parsed.data);
    if (projects.length >= PROJECT_LIMITS.projects) break;
  }
  return projects;
}

/** "Public · 2 of 3 materials named on the page". */
export function projectSummaryLine(project: StudioProject): string {
  const named = project.materials.filter((material) => material.access !== 'private').length;
  const materials =
    project.materials.length === 0
      ? 'no materials listed'
      : `${named} of ${project.materials.length} ${project.materials.length === 1 ? 'material' : 'materials'} named on the page`;
  return `${projectVisibilityLabel(project.visibility)} · ${materials}`;
}
