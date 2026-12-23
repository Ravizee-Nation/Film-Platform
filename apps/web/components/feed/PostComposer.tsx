'use client';

import {
  POST_LIMITS,
  checkPostDraft,
  emptyPostDraft,
  feedKindLabels,
  parsePostDraft,
  postKinds,
  type PostDraft,
} from '@film/domain';
import { useEffect, useState } from 'react';
import { browserPostStorage, type PostStorage } from '../../lib/post-storage';

/**
 * Write a post. It is kept as a draft on this device and checked against the posting
 * rules; nothing is sent, because there are no member accounts to post as.
 */
export function PostComposer({ storage = browserPostStorage }: { storage?: PostStorage }) {
  const [draft, setDraft] = useState<PostDraft>(emptyPostDraft);
  const [loaded, setLoaded] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setDraft(parsePostDraft(storage.read()));
    setLoaded(true);
  }, [storage]);

  useEffect(() => {
    if (!loaded) return;
    if (draft.body.trim() || draft.mediaAlt.trim()) storage.write(draft);
    else storage.clear();
  }, [draft, loaded, storage]);

  const change = (patch: Partial<PostDraft>) => {
    setChecked(false);
    setDraft((current) => ({ ...current, ...patch }));
  };
  const problem = checked ? checkPostDraft(draft).body : undefined;
  const ready = checked && !problem;
  const kind = postKinds.find((candidate) => candidate.key === draft.kind)!;

  return (
    <form
      className="card stack"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
      }}
    >
      <fieldset className="choice">
        <legend>What are you sharing?</legend>
        {postKinds.map((option) => (
          <label key={option.key} className="check">
            <input
              type="radio"
              name="kind"
              value={option.key}
              checked={draft.kind === option.key}
              onChange={() => change({ kind: option.key })}
            />
            <span>
              {option.label}
              <span className="muted small check__detail">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="post-body">Your post</label>
        <textarea
          id="post-body"
          className="input"
          rows={6}
          maxLength={POST_LIMITS.bodyMax}
          value={draft.body}
          onChange={(event) => change({ body: event.target.value })}
          aria-describedby={problem ? 'post-body-hint post-body-error' : 'post-body-hint'}
          aria-invalid={problem ? true : undefined}
        />
        <p id="post-body-hint" className="muted small">
          Plain text. Posts are public, so leave out email addresses and phone numbers.{' '}
          {draft.body.length}/{POST_LIMITS.bodyMax}
        </p>
        {problem ? (
          <p id="post-body-error" className="field-error" role="alert">
            {problem}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="post-media">Describe a picture or clip (optional)</label>
        <input
          id="post-media"
          className="input"
          type="text"
          maxLength={POST_LIMITS.altMax}
          value={draft.mediaAlt}
          onChange={(event) => change({ mediaAlt: event.target.value })}
          aria-describedby="post-media-hint"
        />
        <p id="post-media-hint" className="muted small">
          Uploading is not available yet. When it is, every picture and clip will need a description
          like this for people who cannot see it.
        </p>
      </div>

      <div className="actions">
        <button type="submit" className="button">
          Check my post
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => {
            setChecked(false);
            setDraft(emptyPostDraft());
          }}
        >
          Clear draft
        </button>
      </div>

      {ready ? (
        <div role="status" className="state-message state-message--success">
          <p>
            <strong>This {feedKindLabels[kind.key].toLowerCase()} is ready.</strong> Nothing has
            been posted: posting opens with member accounts. Your draft is kept on this device.
          </p>
        </div>
      ) : null}
    </form>
  );
}
