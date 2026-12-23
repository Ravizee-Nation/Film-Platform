import {
  checkPortfolioItem,
  checkWork,
  DEFAULT_VISIBILITY,
  nextEntryId,
  portfolioKindLabel,
  portfolioKinds,
  STUDIO_LIMITS,
  visibilityLabel,
  visibilityLevels,
  workKindLabel,
  workKinds,
  workVisibilityLevels,
  type PortfolioKind,
  type StudioDraft,
  type Visibility,
  type WorkKind,
  type WorkVisibility,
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
import { sessionStudio, useStudio, type StudioStore } from '../studio';

/**
 * Portfolio items and written works share one screen: a list where each entry's
 * visibility can be changed, and a form that adds an entry. They differ in their
 * kinds, their wording, and the visibility levels on offer (works are never public).
 */
const config = {
  portfolio: {
    noun: 'item',
    listTitle: 'Your portfolio',
    addTitle: 'Add a portfolio item',
    empty:
      'No portfolio items yet. List the headshots, reels, music, artwork and performance samples you want to show.',
    intro:
      'Files cannot be uploaded yet. For now, list what you plan to show and choose who may see each item.',
    kinds: portfolioKinds as readonly { key: string; label: string }[],
    kindLabel: (key: string) => portfolioKindLabel(key as PortfolioKind),
    levels: visibilityLevels as readonly { key: Visibility; label: string; description: string }[],
    textLabel: 'What it shows',
    textHelp: 'One sentence. Screen readers read this out in place of the image or recording.',
    textMax: STUDIO_LIMITS.itemDescription,
    rights: 'I made this, or I have the right to show it.',
    limit: STUDIO_LIMITS.portfolio,
    prefix: 'item',
  },
  works: {
    noun: 'work',
    listTitle: 'Your written works',
    addTitle: 'Add a work',
    empty:
      'No works yet. List the screenplays, scripts, treatments, pitch decks, music and artwork you may want to submit.',
    intro:
      'Files cannot be uploaded yet. For now, list your works and choose who may see each one. Works can be private, shared with members, or shown on request. They are never public.',
    kinds: workKinds as readonly { key: string; label: string }[],
    kindLabel: (key: string) => workKindLabel(key as WorkKind),
    levels: workVisibilityLevels as readonly {
      key: Visibility;
      label: string;
      description: string;
    }[],
    textLabel: 'Logline (optional)',
    textHelp: 'One or two sentences about the work.',
    textMax: STUDIO_LIMITS.logline,
    rights: 'I wrote or made this work, or I hold the right to share it.',
    limit: STUDIO_LIMITS.works,
    prefix: 'work',
  },
} as const;

interface Row {
  id: string;
  title: string;
  kind: string;
  text: string;
  visibility: Visibility;
}
function rowsOf(draft: StudioDraft, mode: 'portfolio' | 'works'): Row[] {
  return mode === 'portfolio'
    ? draft.portfolio.map((item) => ({ ...item, text: item.description }))
    : draft.works.map((work) => ({ ...work, text: work.logline }));
}

export function StudioItemsScreen({
  mode,
  store = sessionStudio,
}: {
  mode: 'portfolio' | 'works';
  store?: StudioStore;
}) {
  const c = config[mode];
  const { draft, change } = useStudio(store);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<string>(c.kinds[0]!.key);
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(DEFAULT_VISIBILITY);
  const [rights, setRights] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  /** The entry whose visibility choices are open. */
  const [editing, setEditing] = useState<string | null>(null);
  /** The entry loaded into the form for editing, if any. */
  const [editId, setEditId] = useState<string | null>(null);

  const rows = rowsOf(draft, mode);
  const textField = mode === 'portfolio' ? 'description' : 'logline';

  const add = () => {
    const fail = (found: Record<string, string>) => {
      setErrors(found);
      setNotice('');
    };
    let added: string;
    if (mode === 'portfolio') {
      const result = checkPortfolioItem({
        title,
        kind: kind as PortfolioKind,
        description: text,
        visibility,
        rightsConfirmed: rights,
      });
      if (!result.ok) return fail(result.errors);
      const { rightsConfirmed: _confirmed, ...item } = result.value;
      added = item.title;
      change((current) => ({
        ...current,
        portfolio: editId
          ? current.portfolio.map((existing) =>
              existing.id === editId ? { id: editId, ...item } : existing,
            )
          : [...current.portfolio, { id: nextEntryId(current.portfolio, c.prefix), ...item }],
      }));
    } else {
      const result = checkWork({
        title,
        kind: kind as WorkKind,
        logline: text,
        visibility: visibility as WorkVisibility,
        rightsConfirmed: rights,
      });
      if (!result.ok) return fail(result.errors);
      const { rightsConfirmed: _confirmed, ...work } = result.value;
      added = work.title;
      change((current) => ({
        ...current,
        works: editId
          ? current.works.map((existing) =>
              existing.id === editId ? { id: editId, ...work } : existing,
            )
          : [...current.works, { id: nextEntryId(current.works, c.prefix), ...work }],
      }));
    }
    resetForm();
    setNotice(editId ? `${added} updated.` : `${added} added as ${visibilityLabel(visibility)}.`);
  };
  const resetForm = () => {
    setTitle('');
    setText('');
    setKind(c.kinds[0]!.key);
    setVisibility(DEFAULT_VISIBILITY);
    setRights(false);
    setErrors({});
    setEditId(null);
  };
  /** Loads an entry into the form. The rights confirmation is asked again on every save. */
  const startEdit = (row: Row) => {
    setTitle(row.title);
    setKind(row.kind);
    setText(row.text);
    setVisibility(row.visibility);
    setRights(false);
    setErrors({});
    setNotice('');
    setEditId(row.id);
  };

  const setRowVisibility = (row: Row, next: Visibility) => {
    change((current) =>
      mode === 'portfolio'
        ? {
            ...current,
            portfolio: current.portfolio.map((item) =>
              item.id === row.id ? { ...item, visibility: next } : item,
            ),
          }
        : {
            ...current,
            works: current.works.map((work) =>
              work.id === row.id ? { ...work, visibility: next as WorkVisibility } : work,
            ),
          },
    );
    setEditing(null);
    setNotice(`${row.title} is now ${visibilityLabel(next)}.`);
  };
  const remove = (row: Row) => {
    change((current) =>
      mode === 'portfolio'
        ? { ...current, portfolio: current.portfolio.filter((item) => item.id !== row.id) }
        : { ...current, works: current.works.filter((work) => work.id !== row.id) },
    );
    if (editId === row.id) resetForm();
    setNotice(`${row.title} removed.`);
  };
  const chosenLevel = visibilityLevels.find((level) => level.key === visibility)!;
  const editingRow = rows.find((row) => row.id === editId);

  return (
    <Screen testID={`studio-${mode}`} form>
      <StudioNotice />
      <Text muted>{c.intro}</Text>
      {mode === 'works' ? (
        <Card>
          <Text variant="small">
            Your work stays yours. Listing it here does not transfer copyright or any other right to
            the platform or to anyone you later share it with.
          </Text>
        </Card>
      ) : null}
      <StudioStatus message={notice} />

      <Card>
        <Heading level="heading">{c.listTitle}</Heading>
        {rows.length === 0 ? <Text muted>{c.empty}</Text> : null}
        {rows.map((row) => (
          <View key={row.id} style={styles.row} testID={`entry-${row.id}`}>
            <View
              accessible
              accessibilityLabel={`${row.title}, ${c.kindLabel(row.kind)}, visible to: ${visibilityLabel(row.visibility)}`}
            >
              <Text style={styles.strong}>{row.title}</Text>
              <Text variant="small" muted>
                {c.kindLabel(row.kind)}
                {row.text ? ` · ${row.text}` : ''}
              </Text>
            </View>
            {editing === row.id ? (
              <ChoiceField
                label={`Who can see ${row.title}`}
                options={c.levels}
                value={row.visibility}
                onChange={(next) => setRowVisibility(row, next)}
              />
            ) : (
              <View style={styles.actions}>
                <Button
                  variant="secondary"
                  label={`${visibilityLabel(row.visibility)}: change`}
                  accessibilityHint={`Choose who can see ${row.title}.`}
                  onPress={() => setEditing(row.id)}
                />
                <Button
                  variant="secondary"
                  label={`Edit ${row.title}`}
                  onPress={() => startEdit(row)}
                />
                <Button
                  variant="secondary"
                  label={`Remove ${row.title}`}
                  onPress={() => remove(row)}
                />
              </View>
            )}
          </View>
        ))}
      </Card>

      {rows.length >= c.limit && !editingRow ? (
        <Card>
          <Text muted>You have reached the limit of {c.limit}. Remove one to add another.</Text>
        </Card>
      ) : (
        <Card>
          <Heading level="heading">{editingRow ? `Edit ${editingRow.title}` : c.addTitle}</Heading>
          <ErrorSummary errors={errors} />
          <TextField
            label="Title"
            value={title}
            maxLength={STUDIO_LIMITS.itemTitle}
            error={errors.title}
            onChangeText={setTitle}
          />
          <ChoiceField label="Type" options={c.kinds} value={kind} onChange={setKind} />
          <TextField
            label={c.textLabel}
            help={c.textHelp}
            value={text}
            maxLength={c.textMax}
            multiline
            error={errors[textField]}
            onChangeText={setText}
          />
          <ChoiceField
            label="Who can see it"
            help={chosenLevel.description}
            options={c.levels}
            value={visibility}
            onChange={setVisibility}
          />
          <CheckRow label={c.rights} checked={rights} error={errors.rights} onChange={setRights} />
          <Button label={editingRow ? 'Save changes' : `Add ${c.noun}`} onPress={add} />
          {editingRow ? <Button variant="secondary" label="Cancel" onPress={resetForm} /> : null}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  strong: { fontWeight: '600' },
});
