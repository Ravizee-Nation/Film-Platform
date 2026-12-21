import type { WorkspaceReport } from '@film/contracts';
import {
  formatRelativeTime,
  listingStateLabels,
  lookedAtShare,
  reportRuling,
  type SeatRole,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { applicantsPath } from './Applicants';
import { withViewpoint } from './WorkspaceShell';

/** Shown to a seat that may not read reports. */
export function ReportsRestricted({ viewingAs }: { viewingAs: SeatRole }) {
  return (
    <StateMessage title="Your seat does not include reports" body={reportRuling(viewingAs).note} />
  );
}

const share = (value: number | null) => (value === null ? 'No applications' : `${value}%`);

/** Counts for the organization's listings. Numbers only: no applicant is named. */
export function ReportView({ report, now }: { report: WorkspaceReport; now: Date }) {
  const { organization, totals, viewingAs, seat } = report;
  const figures: [string, number | string][] = [
    ['Listings open or closed', totals.listings],
    ['Applications received', totals.applications],
    ['Waiting to be looked at', totals.awaiting],
    ['Shortlisted', totals.shortlisted],
    ['Not progressing', totals.declined],
    ['Looked at', share(lookedAtShare(totals))],
  ];
  return (
    <div className="stack">
      <p className="muted small" role="note">
        {reportRuling(viewingAs).note} These are counts of invented applications. Downloads and date
        ranges open with partner accounts.
      </p>
      <section aria-labelledby="report-totals-h" className="stack stack--tight">
        <h2 id="report-totals-h">All listings</h2>
        <ul className="figures">
          {figures.map(([label, value]) => (
            <li key={label} className="card figure">
              <span className="figure__value">{value}</span>
              <span className="muted small">{label}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="report-listings-h" className="card stack stack--tight">
        <h2 id="report-listings-h">By listing</h2>
        {report.listings.length === 0 ? (
          <p className="muted">
            No published listings yet. Numbers appear once a listing is published.
          </p>
        ) : (
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-labelledby="report-listings-h"
          >
            <table className="report-table">
              <thead>
                <tr>
                  <th scope="col">Listing</th>
                  <th scope="col">Status</th>
                  <th scope="col">Applications</th>
                  <th scope="col">Waiting</th>
                  <th scope="col">Reviewed</th>
                  <th scope="col">Shortlisted</th>
                  <th scope="col">Not progressing</th>
                  <th scope="col">Looked at</th>
                </tr>
              </thead>
              <tbody>
                {report.listings.map((row) => (
                  <tr key={row.listingId}>
                    <th scope="row">
                      <Link
                        href={withViewpoint(
                          applicantsPath(organization.id, row.listingId),
                          viewingAs,
                          seat,
                        )}
                      >
                        {row.title}
                      </Link>
                    </th>
                    <td>{listingStateLabels[row.state]}</td>
                    <td>{row.applications}</td>
                    <td>{row.awaiting}</td>
                    <td>{row.reviewed}</td>
                    <td>{row.shortlisted}</td>
                    <td>{row.declined}</td>
                    <td>{share(lookedAtShare(row))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">
          Counted {formatRelativeTime(report.generatedAt, now)} from the same applications the
          review boards show.
        </p>
      </section>
    </div>
  );
}
