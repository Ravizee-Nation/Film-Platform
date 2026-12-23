'use client';

import {
  defaultPrivacyPrefs,
  discoverabilityLevels,
  messagePermissionLevels,
  parseStoredPrivacy,
  privacySummary,
  type PrivacyPrefs,
} from '@film/domain';
import { useEffect, useState } from 'react';
import { browserPrivacyStorage, type PrivacyStorage } from '../../lib/privacy-storage';
import { LoadingState } from '../StateViews';

/** Privacy choices, kept on this device. They take effect when members have accounts. */
export function PrivacyEditor({ storage = browserPrivacyStorage }: { storage?: PrivacyStorage }) {
  const [prefs, setPrefs] = useState<PrivacyPrefs>(defaultPrivacyPrefs);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setPrefs(parseStoredPrivacy(storage.read()));
    setLoaded(true);
  }, [storage]);

  if (!loaded) return <LoadingState label="Opening your privacy choices" count={2} />;

  const change = (next: PrivacyPrefs) => {
    setPrefs(next);
    storage.write(next);
    setNotice('Saved on this device.');
  };
  const radios = <K extends 'discoverable' | 'messages'>(
    name: K,
    legend: string,
    levels: readonly { key: PrivacyPrefs[K]; label: string; description: string }[],
  ) => (
    <fieldset className="card choice">
      <legend>{legend}</legend>
      {levels.map((level) => (
        <label key={level.key} className="check">
          <input
            type="radio"
            name={name}
            checked={prefs[name] === level.key}
            onChange={() => change({ ...prefs, [name]: level.key })}
          />
          <span>
            {level.label}
            <span className="muted small"> · {level.description}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <>
      <p>
        <strong>{privacySummary(prefs)}</strong>
      </p>
      <p role="status" className="muted small">
        {notice}
      </p>
      {radios('discoverable', 'Who can find your profile', discoverabilityLevels)}
      {radios('messages', 'Who can start a conversation with you', messagePermissionLevels)}
      <fieldset className="card choice">
        <legend>What your profile shows</legend>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.showAvailability}
            onChange={(event) => change({ ...prefs, showAvailability: event.target.checked })}
          />
          <span>Show whether I am available for work</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.showLocation}
            onChange={(event) => change({ ...prefs, showLocation: event.target.checked })}
          />
          <span>Show my city</span>
        </label>
      </fieldset>
      <section className="card stack stack--tight" aria-labelledby="blocked-h">
        <h2 id="blocked-h">Blocked people</h2>
        <p className="muted">You have not blocked anyone.</p>
        <p className="muted small">
          Blocking opens with member accounts. A blocked person cannot message you, see your profile
          or find you in search, and is not told.
        </p>
      </section>
    </>
  );
}
