import type { AdminOverview } from '@film/contracts';
import { adminModules, formatWaiting } from '@film/domain';
import Link from 'next/link';

/** Queues with waiting time against target. "Over target" is text, never colour alone. */
export function OverviewTable({ queues }: { queues: AdminOverview['queues'] }) {
  if (queues.length === 0) {
    return (
      <div className="panel">
        <h2>No queues for your role</h2>
        <p className="muted">Your role does not work any queue, or every queue is clear.</p>
      </div>
    );
  }
  return (
    <div className="table-scroll panel">
      <table>
        <caption className="visually-hidden">Work queues</caption>
        <thead>
          <tr>
            <th scope="col">Queue</th>
            <th scope="col" className="num">
              Waiting
            </th>
            <th scope="col">Oldest</th>
            <th scope="col">Target</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {queues.map((queue) => {
            const path = adminModules.find((module) => module.key === queue.module)?.path;
            const over = queue.waiting > 0 && queue.oldestHours > queue.targetHours;
            return (
              <tr key={queue.module}>
                <th scope="row">{path ? <Link href={path}>{queue.label}</Link> : queue.label}</th>
                <td className="num">{queue.waiting}</td>
                <td>{queue.waiting === 0 ? 'None' : formatWaiting(queue.oldestHours)}</td>
                <td>{formatWaiting(queue.targetHours)}</td>
                <td>
                  <span className={`pill ${over ? 'pill--warn' : 'pill--ok'}`}>
                    {queue.waiting === 0 ? 'Clear' : over ? 'Over target' : 'Within target'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
