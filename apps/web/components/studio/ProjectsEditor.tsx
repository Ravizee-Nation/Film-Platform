'use client';

import {
  addMaterial,
  addTeamMember,
  checkProject,
  disciplineLabel,
  disciplines,
  emptyProjectInput,
  materialAccessLabel,
  materialAccessLevels,
  nextEntryId,
  parseStoredProjects,
  PROJECT_LIMITS,
  projectFormats,
  projectStages,
  projectSummaryLine,
  projectVisibilityLabel,
  projectVisibilityLevels,
  toggleSeeking,
  type DisciplineKey,
  type MaterialAccess,
  type ProjectInput,
  type ProjectVisibility,
  type StudioProject,
} from '@film/domain';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { browserProjectsStorage, type ProjectsStorage } from '../../lib/projects-storage';
import { LoadingState } from '../StateViews';
import { Field } from './Field';

const fieldIds: Record<string, string> = {
  title: 'project-title',
  logline: 'project-logline',
  synopsis: 'project-synopsis',
  location: 'project-location',
  rights: 'project-rights',
};

/**
 * The member's projects: a list, and one form that adds a project or saves an edit.
 * Everything stays on this device. Materials are names only; no file is involved.
 */
export function ProjectsEditor({
  storage = browserProjectsStorage,
}: {
  storage?: ProjectsStorage;
}) {
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState<ProjectInput>(emptyProjectInput);
  const [editId, setEditId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [seek, setSeek] = useState<DisciplineKey>(disciplines[0].key);
  const [member, setMember] = useState({ name: '', role: '' });
  const [material, setMaterial] = useState<{ label: string; access: MaterialAccess }>({
    label: '',
    access: 'private',
  });
  const [rowError, setRowError] = useState<{ team?: string; materials?: string }>({});
  const summaryRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProjects(parseStoredProjects(storage.read()));
    setLoaded(true);
  }, [storage]);
  useEffect(() => {
    if (loaded) storage.write(projects);
  }, [projects, loaded, storage]);

  if (!loaded) return <LoadingState label="Opening your projects" count={2} />;

  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));
  const reset = () => {
    setInput(emptyProjectInput());
    setEditId(null);
    setErrors({});
    setRowError({});
    setMember({ name: '', role: '' });
    setMaterial({ label: '', access: 'private' });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = checkProject(input);
    if (!result.ok) {
      setErrors(result.errors);
      setNotice('');
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const saved = result.value;
    setProjects((current) =>
      editId
        ? current.map((project) => (project.id === editId ? { id: editId, ...saved } : project))
        : [...current, { id: nextEntryId(current, 'project'), ...saved }],
    );
    setNotice(
      editId
        ? `${saved.title} updated.`
        : `${saved.title} added. Visible to: ${projectVisibilityLabel(saved.visibility)}.`,
    );
    reset();
    titleRef.current?.focus();
  };
  const startEdit = (project: StudioProject) => {
    const { id, ...rest } = project;
    setInput({ ...rest, rightsConfirmed: false });
    setEditId(id);
    setErrors({});
    setRowError({});
    setNotice('');
    requestAnimationFrame(() => titleRef.current?.focus());
  };
  const remove = (project: StudioProject) => {
    setProjects((current) => current.filter((existing) => existing.id !== project.id));
    if (editId === project.id) reset();
    setNotice(`${project.title} removed.`);
  };
  const addMember = () => {
    const result = addTeamMember(input.team, member.name, member.role);
    if (!result.ok) return setRowError((current) => ({ ...current, team: result.error }));
    set('team', result.list);
    setMember({ name: '', role: '' });
    setRowError((current) => ({ ...current, team: undefined }));
  };
  const addMaterialRow = () => {
    const result = addMaterial(input.materials, material.label, material.access);
    if (!result.ok) return setRowError((current) => ({ ...current, materials: result.error }));
    set('materials', result.list);
    setMaterial({ label: '', access: 'private' });
    setRowError((current) => ({ ...current, materials: undefined }));
  };

  const errorKeys = Object.keys(errors);
  const editing = projects.find((project) => project.id === editId);
  const atLimit = projects.length >= PROJECT_LIMITS.projects && !editing;
  const level = projectVisibilityLevels.find((candidate) => candidate.key === input.visibility)!;

  return (
    <>
      <p className="muted">
        Describe the projects you are developing: what they are, who is on them and what they need.
        A project is visible only to you until you choose otherwise.
      </p>
      <p className="banner" role="note">
        Materials are listed by name only. No file is uploaded, and listing a material gives nobody
        the right to open it.
      </p>
      <p role="status" className="muted small">
        {notice}
      </p>

      <section className="card stack stack--tight" aria-labelledby="projects-list-h">
        <h2 id="projects-list-h">Your projects</h2>
        {projects.length === 0 ? (
          <p className="muted">No projects yet. Add the first one below.</p>
        ) : (
          <ul className="entries">
            {projects.map((project) => (
              <li key={project.id}>
                <div>
                  <strong>{project.title}</strong>
                  <p className="muted small">
                    {project.format} · {project.stage} · {projectSummaryLine(project)}
                  </p>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="button button--secondary"
                    aria-label={`Edit ${project.title}`}
                    aria-pressed={editId === project.id}
                    onClick={() => startEdit(project)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="button button--secondary"
                    aria-label={`Remove ${project.title}`}
                    onClick={() => remove(project)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {atLimit ? (
        <p className="card muted">
          You have reached the limit of {PROJECT_LIMITS.projects} projects. Remove one to add
          another.
        </p>
      ) : (
        <form className="card stack" noValidate onSubmit={submit} aria-labelledby="project-form-h">
          <h2 id="project-form-h">{editing ? `Edit ${editing.title}` : 'Add a project'}</h2>
          {errorKeys.length > 0 ? (
            <div className="error-summary card" role="alert" tabIndex={-1} ref={summaryRef}>
              <h3>
                {errorKeys.length === 1
                  ? 'One thing needs attention'
                  : `${errorKeys.length} things need attention`}
              </h3>
              <ul>
                {errorKeys.map((key) => (
                  <li key={key}>
                    <a href={`#${fieldIds[key]}`}>{errors[key]}</a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Field id={fieldIds.title!} label="Title" error={errors.title}>
            {(control) => (
              <input
                {...control}
                ref={titleRef}
                className="input"
                value={input.title}
                maxLength={PROJECT_LIMITS.title}
                onChange={(event) => set('title', event.target.value)}
              />
            )}
          </Field>
          <Field id="project-format" label="Format">
            {(control) => (
              <select
                {...control}
                className="input"
                value={input.format}
                onChange={(event) => set('format', event.target.value as ProjectInput['format'])}
              >
                {projectFormats.map((format) => (
                  <option key={format}>{format}</option>
                ))}
              </select>
            )}
          </Field>
          <Field id="project-stage" label="Stage">
            {(control) => (
              <select
                {...control}
                className="input"
                value={input.stage}
                onChange={(event) => set('stage', event.target.value as ProjectInput['stage'])}
              >
                {projectStages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
            )}
          </Field>
          <Field
            id={fieldIds.location!}
            label="City (optional)"
            help="City only. Never a street address or a shooting location that is not public."
            error={errors.location}
          >
            {(control) => (
              <input
                {...control}
                className="input"
                value={input.location}
                maxLength={PROJECT_LIMITS.location}
                onChange={(event) => set('location', event.target.value)}
              />
            )}
          </Field>
          <Field
            id={fieldIds.logline!}
            label="Logline"
            help="One sentence. This is the first thing a visitor reads."
            error={errors.logline}
          >
            {(control) => (
              <textarea
                {...control}
                className="input"
                rows={2}
                value={input.logline}
                maxLength={PROJECT_LIMITS.logline}
                onChange={(event) => set('logline', event.target.value)}
              />
            )}
          </Field>
          <Field
            id={fieldIds.synopsis!}
            label="About the project (optional)"
            help="A short public paragraph. Do not paste a script, treatment or anything you would not publish."
            error={errors.synopsis}
          >
            {(control) => (
              <textarea
                {...control}
                className="input"
                rows={4}
                value={input.synopsis}
                maxLength={PROJECT_LIMITS.synopsis}
                onChange={(event) => set('synopsis', event.target.value)}
              />
            )}
          </Field>

          <fieldset className="choice">
            <legend>Looking for</legend>
            <p className="muted small">
              Up to {PROJECT_LIMITS.seeking} disciplines. {input.seeking.length} chosen.
            </p>
            {input.seeking.length > 0 ? (
              <ul className="entries" aria-label="Disciplines the project is looking for">
                {input.seeking.map((key) => (
                  <li key={key}>
                    <span>{disciplineLabel(key)}</span>
                    <button
                      type="button"
                      className="button button--secondary"
                      aria-label={`Remove ${disciplineLabel(key)}`}
                      onClick={() => set('seeking', toggleSeeking(input.seeking, key))}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="actions">
              <label className="field">
                <span className="visually-hidden">Discipline to add</span>
                <select
                  className="input"
                  value={seek}
                  onChange={(event) => setSeek(event.target.value as DisciplineKey)}
                >
                  {disciplines.map((discipline) => (
                    <option key={discipline.key} value={discipline.key}>
                      {discipline.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="button button--secondary"
                disabled={
                  input.seeking.includes(seek) || input.seeking.length >= PROJECT_LIMITS.seeking
                }
                onClick={() => set('seeking', toggleSeeking(input.seeking, seek))}
              >
                Add discipline
              </button>
            </div>
          </fieldset>

          <fieldset className="choice">
            <legend>Team</legend>
            {input.team.length > 0 ? (
              <ul className="entries" aria-label="People on the project">
                {input.team.map((person) => (
                  <li key={`${person.name}-${person.role}`}>
                    <span>
                      {person.name} · {person.role}
                    </span>
                    <button
                      type="button"
                      className="button button--secondary"
                      aria-label={`Remove ${person.name}`}
                      onClick={() =>
                        set(
                          'team',
                          input.team.filter((existing) => existing !== person),
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <Field id="project-member-name" label="Name">
              {(control) => (
                <input
                  {...control}
                  className="input"
                  value={member.name}
                  maxLength={PROJECT_LIMITS.memberName}
                  onChange={(event) => setMember({ ...member, name: event.target.value })}
                />
              )}
            </Field>
            <Field
              id="project-member-role"
              label="Role on the project"
              error={rowError.team}
              announceError
            >
              {(control) => (
                <input
                  {...control}
                  className="input"
                  value={member.role}
                  maxLength={PROJECT_LIMITS.memberRole}
                  onChange={(event) => setMember({ ...member, role: event.target.value })}
                />
              )}
            </Field>
            <p className="muted small">Only list people who have agreed to be named.</p>
            <div className="actions">
              <button type="button" className="button button--secondary" onClick={addMember}>
                Add person
              </button>
            </div>
          </fieldset>

          <fieldset className="choice">
            <legend>Materials</legend>
            {input.materials.length > 0 ? (
              <ul className="entries" aria-label="Materials">
                {input.materials.map((row) => (
                  <li key={row.label}>
                    <span>{row.label}</span>
                    <div className="actions">
                      <label className="field">
                        <span className="visually-hidden">Who can see {row.label}</span>
                        <select
                          className="input"
                          value={row.access}
                          onChange={(event) =>
                            set(
                              'materials',
                              input.materials.map((existing) =>
                                existing === row
                                  ? { ...row, access: event.target.value as MaterialAccess }
                                  : existing,
                              ),
                            )
                          }
                        >
                          {materialAccessLevels.map((option) => (
                            <option key={option.key} value={option.key}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="button button--secondary"
                        aria-label={`Remove ${row.label}`}
                        onClick={() =>
                          set(
                            'materials',
                            input.materials.filter((existing) => existing !== row),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            <Field
              id="project-material-label"
              label="Material name"
              help={`For example "Pilot script". New materials start as ${materialAccessLabel('private')}, which means they are not mentioned on the project page.`}
              error={rowError.materials}
              announceError
            >
              {(control) => (
                <input
                  {...control}
                  className="input"
                  value={material.label}
                  maxLength={PROJECT_LIMITS.materialLabel}
                  onChange={(event) => setMaterial({ ...material, label: event.target.value })}
                />
              )}
            </Field>
            <div className="actions">
              <button type="button" className="button button--secondary" onClick={addMaterialRow}>
                Add material
              </button>
            </div>
          </fieldset>

          <Field id="project-visibility" label="Who can see the project" help={level.description}>
            {(control) => (
              <select
                {...control}
                className="input"
                value={input.visibility}
                onChange={(event) => set('visibility', event.target.value as ProjectVisibility)}
              >
                {projectVisibilityLevels.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div>
            <label className="check">
              <input
                id={fieldIds.rights}
                type="checkbox"
                checked={input.rightsConfirmed}
                aria-invalid={errors.rights ? true : undefined}
                aria-describedby={errors.rights ? `${fieldIds.rights}-error` : undefined}
                onChange={(event) => set('rightsConfirmed', event.target.checked)}
              />
              <span>This is my project, or I have the right to describe it here.</span>
            </label>
            {errors.rights ? (
              <p className="field-error" id={`${fieldIds.rights}-error`}>
                {errors.rights}
              </p>
            ) : null}
          </div>
          <div className="actions">
            <button type="submit" className="button">
              {editing ? 'Save changes' : 'Add project'}
            </button>
            {editing ? (
              <button type="button" className="button button--secondary" onClick={reset}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      )}
    </>
  );
}
