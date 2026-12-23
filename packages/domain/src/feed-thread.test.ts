import { describe, expect, it } from 'vitest';
import {
  checkPostDraft,
  commentsLine,
  emptyPostDraft,
  isArticle,
  parsePostDraft,
  postKinds,
} from './feed-thread';
import { feedItemKinds } from './feed';

describe('feed threads', () => {
  it('news, updates and resources are articles; the rest are posts', () => {
    expect(feedItemKinds.filter(isArticle)).toEqual([
      'news',
      'studio_update',
      'partner_announcement',
      'resource',
    ]);
  });

  it('says how many comments are shown out of how many', () => {
    expect(commentsLine(0, 0)).toBe('No comments yet');
    expect(commentsLine(1, 1)).toBe('1 comment');
    expect(commentsLine(3, 3)).toBe('3 comments');
    expect(commentsLine(4, 31)).toBe('Latest 4 of 31 comments');
  });

  it('members can only write the three member kinds', () => {
    expect(postKinds.map((kind) => kind.key)).toEqual(['post', 'project_update', 'collaboration']);
    expect(
      parsePostDraft({ kind: 'news', body: 'Pretending to be the agency.', mediaAlt: '' }),
    ).toEqual(emptyPostDraft());
  });

  it('a post needs real text and no contact details', () => {
    const draft = emptyPostDraft();
    expect(checkPostDraft(draft).body).toMatch(/at least 10/);
    expect(checkPostDraft({ ...draft, body: '   short   ' }).body).toMatch(/at least 10/);
    expect(checkPostDraft({ ...draft, body: 'Wrapped principal photography today.' })).toEqual({});
    expect(
      checkPostDraft({ ...draft, body: 'Email me at lena@example.test for details' }).body,
    ).toMatch(/email address or phone number/);
    expect(
      checkPostDraft({ ...draft, body: 'Call +44 7700 900123 to join the crew' }).body,
    ).toMatch(/email address or phone number/);
    expect(checkPostDraft({ ...draft, body: 'We shot 12 scenes in 3 days in 2026.' })).toEqual({});
  });

  it('restores a saved draft and ignores a broken one', () => {
    const saved = { kind: 'collaboration', body: 'Looking for an editor.', mediaAlt: 'A still.' };
    expect(parsePostDraft(saved)).toEqual(saved);
    expect(parsePostDraft('nonsense')).toEqual(emptyPostDraft());
    expect(parsePostDraft({ ...saved, body: 'x'.repeat(1501) })).toEqual(emptyPostDraft());
  });
});
