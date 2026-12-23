import {
  POST_LIMITS,
  checkPostDraft,
  emptyPostDraft,
  feedKindLabels,
  postKinds,
  type PostDraft,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ChoiceField, Screen, StateMessage, Text, TextField } from '../components';
import { memoryPostDraft, type PostDraftStore } from '../feed';
import { usePalette } from '../theme';

/**
 * Write a post. It is checked against the posting rules and kept while the app is
 * open; nothing is sent, because there are no member accounts to post as.
 */
export function PostComposerScreen({ store = memoryPostDraft }: { store?: PostDraftStore }) {
  const palette = usePalette();
  const [draft, setDraft] = useState<PostDraft>(() => store.read());
  const [checked, setChecked] = useState(false);

  const change = (patch: Partial<PostDraft>) => {
    const next = { ...draft, ...patch };
    setChecked(false);
    setDraft(next);
    store.write(next);
  };
  const problem = checked ? checkPostDraft(draft).body : undefined;

  return (
    <Screen testID="post-composer" form>
      <View style={[styles.banner, { borderColor: palette.border }]}>
        <Text variant="small" muted>
          Draft only. There are no member accounts yet, so nothing is posted and no one else can see
          what you write. It is kept while the app is open.
        </Text>
      </View>
      <ChoiceField
        label="What are you sharing?"
        options={postKinds}
        value={draft.kind}
        onChange={(kind) => change({ kind })}
      />
      <TextField
        label="Your post"
        help="Plain text. Posts are public, so leave out email addresses and phone numbers."
        value={draft.body}
        maxLength={POST_LIMITS.bodyMax}
        multiline
        error={problem}
        onChangeText={(body) => change({ body })}
      />
      <TextField
        label="Describe a picture or clip (optional)"
        help="Uploading is not available yet. Every picture and clip will need a description like this."
        value={draft.mediaAlt}
        maxLength={POST_LIMITS.altMax}
        onChangeText={(mediaAlt) => change({ mediaAlt })}
      />
      <Button label="Check my post" onPress={() => setChecked(true)} />
      <Button
        variant="secondary"
        label="Clear draft"
        onPress={() => {
          setChecked(false);
          setDraft(emptyPostDraft());
          store.write(emptyPostDraft());
        }}
      />
      {checked && !problem ? (
        <StateMessage
          title={`This ${feedKindLabels[draft.kind].toLowerCase()} is ready`}
          body="Nothing has been posted: posting opens with member accounts."
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
});
