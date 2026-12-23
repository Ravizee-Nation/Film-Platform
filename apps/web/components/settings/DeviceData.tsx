'use client';

import { dataRights } from '@film/domain';
import { useEffect, useState } from 'react';
import {
  browserDeviceStore,
  clearDeviceData,
  heldDeviceData,
  type DeviceStore,
} from '../../lib/device-data';

type Held = ReturnType<typeof heldDeviceData>;

/** What this browser holds, with a real way to clear it; and what accounts will offer. */
export function DeviceData({ store = browserDeviceStore }: { store?: DeviceStore }) {
  const [held, setHeld] = useState<Held | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => setHeld(heldDeviceData(store)), [store]);

  const clear = () => {
    const removed = clearDeviceData(store);
    setHeld(heldDeviceData(store));
    setConfirming(false);
    setNotice(
      removed === 0
        ? 'There was nothing to clear.'
        : 'Everything kept in this browser was cleared.',
    );
  };

  return (
    <>
      <section className="card stack stack--tight" aria-labelledby="held-h">
        <h2 id="held-h">What this browser holds</h2>
        <p className="muted small">
          Until accounts open, everything you enter stays in this browser. None of it has been sent
          to the platform.
        </p>
        {held === null ? null : held.length === 0 ? (
          <p className="muted">Nothing is kept in this browser.</p>
        ) : (
          <ul aria-label="Kept in this browser">
            {held.map((kind) => (
              <li key={kind.prefix}>
                {kind.label}
                {kind.count > 1 ? <span className="muted small"> · {kind.count}</span> : null}
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="muted small">
          {notice}
        </p>
        {confirming ? (
          <div className="stack stack--tight">
            <p>
              <strong>Clear everything kept in this browser?</strong> This cannot be undone.
            </p>
            <div className="actions">
              <button type="button" className="button" onClick={clear}>
                Yes, clear everything
              </button>
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setConfirming(false)}
              >
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <div className="actions">
            <button
              type="button"
              className="button button--secondary"
              disabled={!held || held.length === 0}
              onClick={() => setConfirming(true)}
            >
              Clear everything on this device
            </button>
          </div>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="rights-h">
        <h2 id="rights-h">When you have an account</h2>
        <dl className="answers">
          {dataRights.map((right) => (
            <div key={right.key}>
              <dt>{right.title}</dt>
              <dd>{right.body}</dd>
            </div>
          ))}
        </dl>
        <p className="banner" role="note">
          None of these is available yet: there are no accounts, so the platform holds nothing about
          you to download or delete.
        </p>
      </section>
    </>
  );
}
