'use client';

import type { ContentReport } from '@film/contracts';
import {
  contentReportStatusLabels,
  reportCategoryLabel,
  reportDecisions,
  reportSubjectLabel,
  waitingAgainstTarget,
} from '@film/domain';
import { CaseCard, decidedBy, type DecideAction } from './CaseCard';

const OPTIONS = reportDecisions.map((decision) => ({ value: decision.key, label: decision.label }));

/** One reported item: what was reported and why. Reporters are counted, never named. */
export function ReportCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: ContentReport;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const people = item.reportCount === 1 ? '1 person' : `${item.reportCount} people`;
  const quoteId = `reported-${item.id}`;
  return (
    <CaseCard
      id={item.id}
      title={item.subject.label}
      subtitle={`${reportSubjectLabel(item.subject.type)} · ${reportCategoryLabel(item.category)} · reported by ${people}`}
      waiting={waitingAgainstTarget(item.firstReportedAt, now, targetHours)}
      decided={
        item.status === 'open'
          ? undefined
          : {
              label: decidedBy(contentReportStatusLabels[item.status], item.decidedBy),
              tone: item.status === 'removed' ? 'bad' : 'ok',
            }
      }
      options={OPTIONS}
      hint="If you remove it, the author is told this reason."
      decide={decide}
    >
      <div>
        <h3 id={quoteId} className="case__label">
          Reported content
        </h3>
        <blockquote aria-labelledby={quoteId}>{item.subject.excerpt}</blockquote>
        {item.subject.type === 'message' ? (
          <p className="muted small">
            Only the reported message is shown. The rest of the conversation is not open to
            moderators.
          </p>
        ) : null}
      </div>
      <div>
        <h3 className="case__label">What the report says</h3>
        <p>{item.reporterNote}</p>
      </div>
    </CaseCard>
  );
}
