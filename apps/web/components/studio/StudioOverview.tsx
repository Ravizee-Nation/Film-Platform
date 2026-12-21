'use client';

import type { SampleStudioResult } from '@film/contracts';
import {
  checkStudio,
  emptyStudio,
  parseStoredStudio,
  studioHasContent,
  visibilityCounts,
  visibilityLevels,
} from '@film/domain';
import Link from 'next/link';
import { Fragment, useState } from 'react';
import type { StudioStorage } from '../../lib/studio-storage';
import { LoadingState } from '../StateViews';
import { useStudio } from './useStudio';

export type SampleLoader = () => Promise<SampleStudioResult>;

/** Asks this site for the fictional sample studio. Never throws. */
export const loadSampleStudio: SampleLoader = async () => {
  try {
    const response = await fetch('/api/studio/sample', { headers: { accept: 'application/json' } });
    return (await response.json()) as SampleStudioResult;
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
};

const sectionPath = {
  profile: '/studio/profile',
  credits: '/studio/credits',
  portfolio: '/studio/portfolio',
  works: '/studio/works',
} as const;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function StudioOverview({
  storage,
  loadSample = loadSampleStudio,
}: {
  storage?: StudioStorage;
  loadSample?: SampleLoader;
}) {
  const { draft, loaded, change } = useStudio(storage);
  const [sample, setSample] = useState<'idle' | 'loading' | 'unavailable' | 'not_found'>('idle');
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');

  if (!loaded) return <LoadingState label="Opening your studio" count={2} />;

  const useSample = async () => {
    setSample('loading');
    setNotice('');
    const result = await loadSample();
    if (!result.ok) {
      setSample(result.reason);
      return;
    }
    // The sample is checked like any stored draft before it is used.
    const studio = parseStoredStudio(result.studio);
    if (!studioHasContent(studio)) {
      setSample('unavailable');
      return;
    }
    change(studio);
    setSample('idle');
    setNotice('Sample studio loaded. Everything in it is fictional.');
  };

  if (!studioHasContent(draft)) {
    return (
      <>
        <section className="card stack stack--tight" aria-labelledby="start-h">
          <h2 id="start-h">Your studio is empty</h2>
          <p className="muted">
            Start with your name and the disciplines you work in. You can add credits, portfolio
            items and written works afterwards, and choose who may see each one.
          </p>
          <div className="actions">
            <Link className="button" href="/studio/profile">
              Start your profile
            </Link>
            <button
              type="button"
              className="button button--secondary"
              onClick={useSample}
              disabled={sample === 'loading'}
            >
              {sample === 'loading' ? 'Loading the sample…' : 'Load a sample studio'}
            </button>
          </div>
          <p className="muted small">
            The sample belongs to a fictional screenwriter and shows every section filled in.
          </p>
          {sample === 'unavailable' ? (
            <p className="field-error" role="alert">
              We couldn&apos;t load the sample. Check your connection and try again.
            </p>
          ) : null}
          {sample === 'not_found' ? (
            <p className="field-error" role="alert">
              Sample content is switched off here.
            </p>
          ) : null}
        </section>
        <p role="status" className="muted small">
          {notice}
        </p>
      </>
    );
  }

  const check = checkStudio(draft);
  const counts = visibilityCounts(draft);
  const toDo = check.steps.filter((step) => !step.done);
  const clear = () => {
    change(emptyStudio());
    setConfirmClear(false);
    setNotice('Studio cleared from this device.');
  };

  return (
    <>
      {draft.sample ? (
        <p className="banner" role="note">
          Sample studio. {draft.name} is fictional. Edit anything to see how the studio works.
        </p>
      ) : null}
      <p role="status" className="muted small">
        {notice}
      </p>

      <section className="card stack stack--tight" aria-labelledby="strength-h">
        <h2 id="strength-h">Profile strength</h2>
        <p>
          <progress
            className="meter"
            max={check.total}
            value={check.done}
            aria-label="Profile strength"
            aria-valuetext={`${check.done} of ${check.total} steps done`}
          />{' '}
          <strong>{check.percent}%</strong>{' '}
          <span className="muted">
            ({check.done} of {check.total} steps done)
          </span>
        </p>
        {toDo.length === 0 ? (
          <p>Every step is done.</p>
        ) : (
          <>
            <h3>Next steps</h3>
            <ul className="steps">
              {toDo.map((step) => (
                <li key={step.key}>
                  <Link href={sectionPath[step.section]}>{step.label}</Link>
                  {step.required ? <span className="pill pill--closing_soon">Needed</span> : null}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="small">
          {check.ready ? (
            <Link href="/profile">See your profile as a visitor would</Link>
          ) : (
            <span className="muted">
              Your profile can be previewed once the steps marked Needed are done.
            </span>
          )}
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="sections-h">
        <h2 id="sections-h">Your studio</h2>
        <ul className="settings">
          <li>
            <Link href="/studio/profile">Profile</Link>
            <span className="muted">
              {count(draft.disciplines.length, 'discipline', 'disciplines')},{' '}
              {count(draft.skills.length, 'skill', 'skills')}
            </span>
          </li>
          <li>
            <Link href="/studio/credits">Credits</Link>
            <span className="muted">{count(draft.credits.length, 'credit', 'credits')}</span>
          </li>
          <li>
            <Link href="/studio/portfolio">Portfolio</Link>
            <span className="muted">{count(draft.portfolio.length, 'item', 'items')}</span>
          </li>
          <li>
            <Link href="/studio/works">Written works</Link>
            <span className="muted">{count(draft.works.length, 'work', 'works')}</span>
          </li>
        </ul>
      </section>

      <section className="card stack stack--tight" aria-labelledby="visibility-h">
        <h2 id="visibility-h">Who can see your work</h2>
        <p className="muted small">
          Portfolio items and written works, counted by the visibility you chose. New items start as
          Only me.
        </p>
        <dl className="defs">
          {visibilityLevels.map((level) => (
            <Fragment key={level.key}>
              <dt>{level.label}</dt>
              <dd>
                {count(counts[level.key], 'item', 'items')}
                <span className="muted small"> · {level.description}</span>
              </dd>
            </Fragment>
          ))}
        </dl>
      </section>

      <section className="card stack stack--tight" aria-labelledby="clear-h">
        <h2 id="clear-h">Clear this studio</h2>
        <p className="muted small">
          Removes the draft from this device. There is no copy anywhere else, so this cannot be
          undone.
        </p>
        {confirmClear ? (
          <div className="actions" role="group" aria-label="Confirm clearing the studio">
            <button type="button" className="button" onClick={clear}>
              Yes, clear everything
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmClear(false)}
            >
              Keep my studio
            </button>
          </div>
        ) : (
          <div className="actions">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmClear(true)}
            >
              Clear studio
            </button>
          </div>
        )}
      </section>
    </>
  );
}
