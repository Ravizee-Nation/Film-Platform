import {
  addMaterial,
  checkProject,
  emptyProjectInput,
  materialAccessLabel,
  nextEntryId,
  PROJECT_LIMITS,
  projectFormats,
  projectStages,
  projectSummaryLine,
  projectVisibilityLabel,
  projectVisibilityLevels,
  type ProjectInput,
  type StudioProject,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  CheckRow,
  ChoiceField,
  ErrorSummary,
  Heading,
  Screen,
  StudioNotice,
  StudioStatus,
  Text,
  TextField,
} from '../components';
import { sessionProjects, useProjects, type ProjectsStore } from '../projects';

const formats = projectFormats.map((format) => ({ key: format, label: format }));
const stages = projectStages.map((stage) => ({ key: stage, label: stage }));

/**
 * The member's projects on the phone: a list and one form that adds or edits. Team
 * and "looking for" are edited on the web for now; they are kept when a project is
 * edited here.
 */
export function StudioProjectsScreen({ store = sessionProjects }: { store?: ProjectsStore }) {
  const { projects, change } = useProjects(store);
  const [input, setInput] = useState<ProjectInput>(emptyProjectInput);
  const [editId, setEditId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [material, setMaterial] = useState('');
  const [materialError, setMaterialError] = useState<string | undefined>();

  const set = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));
  const reset = () => {
    setInput(emptyProjectInput());
    setEditId(null);
    setErrors({});
    setMaterial('');
    setMaterialError(undefined);
  };
  const save = () => {
    const result = checkProject(input);
    if (!result.ok) {
      setErrors(result.errors);
      setNotice('');
      return;
    }
    const saved = result.value;
    change((current) =>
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
  };
  const startEdit = (project: StudioProject) => {
    const { id, ...rest } = project;
    setInput({ ...rest, rightsConfirmed: false });
    setEditId(id);
    setErrors({});
    setNotice('');
  };
  const remove = (project: StudioProject) => {
    change((current) => current.filter((existing) => existing.id !== project.id));
    if (editId === project.id) reset();
    setNotice(`${project.title} removed.`);
  };
  const addMaterialRow = () => {
    const result = addMaterial(input.materials, material);
    if (!result.ok) return setMaterialError(result.error);
    set('materials', result.list);
    setMaterial('');
    setMaterialError(undefined);
  };

  const editing = projects.find((project) => project.id === editId);
  const atLimit = projects.length >= PROJECT_LIMITS.projects && !editing;
  const level = projectVisibilityLevels.find((candidate) => candidate.key === input.visibility)!;

  return (
    <Screen testID="studio-projects" form>
      <StudioNotice />
      <Text muted>
        Describe the projects you are developing. A project is visible only to you until you choose
        otherwise.
      </Text>
      <Card>
        <Text variant="small">
          Materials are listed by name only. No file is uploaded, and listing a material gives
          nobody the right to open it.
        </Text>
      </Card>
      <StudioStatus message={notice} />

      <Card>
        <Heading level="heading">Your projects</Heading>
        {projects.length === 0 ? (
          <Text muted>No projects yet. Add the first one below.</Text>
        ) : null}
        {projects.map((project) => (
          <View key={project.id} style={styles.row} testID={`project-${project.id}`}>
            <Text style={styles.strong}>{project.title}</Text>
            <Text variant="small" muted>
              {project.format} · {project.stage} · {projectSummaryLine(project)}
            </Text>
            <View style={styles.actions}>
              <Button
                variant="secondary"
                label={`Edit ${project.title}`}
                onPress={() => startEdit(project)}
              />
              <Button
                variant="secondary"
                label={`Remove ${project.title}`}
                onPress={() => remove(project)}
              />
            </View>
          </View>
        ))}
      </Card>

      {atLimit ? (
        <Card>
          <Text muted>
            You have reached the limit of {PROJECT_LIMITS.projects} projects. Remove one to add
            another.
          </Text>
        </Card>
      ) : (
        <Card>
          <Heading level="heading">{editing ? `Edit ${editing.title}` : 'Add a project'}</Heading>
          <ErrorSummary errors={errors} />
          <TextField
            label="Title"
            value={input.title}
            maxLength={PROJECT_LIMITS.title}
            error={errors.title}
            onChangeText={(value) => set('title', value)}
          />
          <ChoiceField
            label="Format"
            options={formats}
            value={input.format}
            onChange={(value) => set('format', value)}
          />
          <ChoiceField
            label="Stage"
            options={stages}
            value={input.stage}
            onChange={(value) => set('stage', value)}
          />
          <TextField
            label="Logline"
            help="One sentence. This is the first thing a visitor reads."
            value={input.logline}
            maxLength={PROJECT_LIMITS.logline}
            multiline
            error={errors.logline}
            onChangeText={(value) => set('logline', value)}
          />
          <TextField
            label="About the project (optional)"
            help="A short public paragraph. Do not paste a script or anything you would not publish."
            value={input.synopsis}
            maxLength={PROJECT_LIMITS.synopsis}
            multiline
            error={errors.synopsis}
            onChangeText={(value) => set('synopsis', value)}
          />

          <Heading level="heading">Materials</Heading>
          {input.materials.map((row) => (
            <View key={row.label} style={styles.row} testID={`material-${row.label}`}>
              <Text>
                {row.label} · {materialAccessLabel(row.access)}
              </Text>
              <Button
                variant="secondary"
                label={`Remove ${row.label}`}
                onPress={() =>
                  set(
                    'materials',
                    input.materials.filter((existing) => existing !== row),
                  )
                }
              />
            </View>
          ))}
          <TextField
            label="Material name"
            help="For example “Pilot script”. New materials are Only me: not mentioned on the project page. Change who can see each one on the web."
            value={material}
            maxLength={PROJECT_LIMITS.materialLabel}
            error={materialError}
            onChangeText={setMaterial}
          />
          <Button variant="secondary" label="Add material" onPress={addMaterialRow} />

          <ChoiceField
            label="Who can see the project"
            help={level.description}
            options={projectVisibilityLevels}
            value={input.visibility}
            onChange={(value) => set('visibility', value)}
          />
          <CheckRow
            label="This is my project, or I have the right to describe it here."
            checked={input.rightsConfirmed}
            error={errors.rights}
            onChange={(value) => set('rightsConfirmed', value)}
          />
          <Button label={editing ? 'Save changes' : 'Add project'} onPress={save} />
          {editing ? <Button variant="secondary" label="Cancel" onPress={reset} /> : null}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs, paddingVertical: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  strong: { fontWeight: '600' },
});
