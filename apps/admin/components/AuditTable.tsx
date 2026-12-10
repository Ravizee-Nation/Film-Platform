import type { AuditEntry } from '@film/contracts';
import { staffRoles } from '@film/domain';

const roleLabel = (key: string) => staffRoles.find((role) => role.key === key)?.label ?? key;

/** Dates in UTC so every staff member reads the same time. */
export function formatAuditTime(iso: string): string {
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export function AuditTable({ items }: { items: AuditEntry[] }) {
  if (items.length === 0) {
    return (
      <div className="panel">
        <h2>No audit records yet</h2>
        <p className="muted">Decisions and refused admin requests appear here as they happen.</p>
      </div>
    );
  }
  return (
    <div className="table-scroll panel">
      <table>
        <caption className="visually-hidden">Audit records, newest first</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Who</th>
            <th scope="col">Action</th>
            <th scope="col">Target</th>
            <th scope="col">Reason or detail</th>
            <th scope="col">Outcome</th>
          </tr>
        </thead>
        <tbody>
          {items.map((entry) => (
            <tr key={entry.id}>
              <td className="nowrap">
                <time dateTime={entry.at}>{formatAuditTime(entry.at)}</time>
              </td>
              <td>
                {entry.actor.name}
                <br />
                <span className="muted small">{roleLabel(entry.actor.role)}</span>
              </td>
              <td>
                <code>{entry.action}</code>
              </td>
              <td>{entry.target ? entry.target.label : '—'}</td>
              <td>
                {entry.reason ??
                  (entry.details
                    ? Object.entries(entry.details)
                        .map(([key, value]) => `${key}: ${value}`)
                        .join('; ')
                    : '—')}
              </td>
              <td>
                <span className={`pill ${entry.outcome === 'allowed' ? 'pill--ok' : 'pill--bad'}`}>
                  {entry.outcome === 'allowed' ? 'Allowed' : 'Denied'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
