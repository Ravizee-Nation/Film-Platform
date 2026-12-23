import type {
  AdminInsights,
  AdminSystemStatus,
  PlatformSettings,
  StaffDirectory,
} from '@film/contracts';
import { adminModules, insightValue, rolePermissions, staffRoles } from '@film/domain';
import { formatAuditTime } from './AuditTable';

export function InsightGroups({ insights }: { insights: AdminInsights }) {
  if (insights.groups.length === 0) {
    return (
      <div className="panel">
        <h2>No figures yet</h2>
        <p className="muted">Figures appear once the platform has activity to count.</p>
      </div>
    );
  }
  return (
    <>
      {insights.groups.map((group) => (
        <div className="panel table-scroll" key={group.heading}>
          <table>
            <caption>{group.heading}</caption>
            <thead>
              <tr>
                <th scope="col">Figure</th>
                <th scope="col" className="num">
                  {insights.period}
                </th>
              </tr>
            </thead>
            <tbody>
              {group.figures.map((figure) => (
                <tr key={figure.label}>
                  <th scope="row">{figure.label}</th>
                  <td className="num">{insightValue(figure.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}

export function SystemChecks({ status }: { status: AdminSystemStatus }) {
  return (
    <div className="panel table-scroll">
      <table>
        <caption>
          {status.environment} environment · API version {status.apiVersion} · checked{' '}
          {formatAuditTime(status.checkedAt)}
        </caption>
        <thead>
          <tr>
            <th scope="col">Check</th>
            <th scope="col">Result</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          {status.checks.map((check) => (
            <tr key={check.name}>
              <th scope="row">{check.name}</th>
              <td>
                <span className={`pill pill--${check.ok ? 'ok' : 'warn'}`}>
                  {check.ok ? 'OK' : 'Needs attention'}
                </span>
              </td>
              <td>{check.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const roleLabel = (key: string) => staffRoles.find((role) => role.key === key)?.label ?? key;

export function StaffTable({ directory }: { directory: StaffDirectory }) {
  if (directory.members.length === 0) {
    return (
      <div className="panel">
        <h2>No staff accounts yet</h2>
        <p className="muted">Staff accounts appear here once staff sign-in exists.</p>
      </div>
    );
  }
  return (
    <div className="panel table-scroll">
      <table>
        <caption>Staff</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Role</th>
            <th scope="col">Two-factor sign-in</th>
            <th scope="col">Last active</th>
          </tr>
        </thead>
        <tbody>
          {directory.members.map((member) => (
            <tr key={member.id}>
              <th scope="row">{member.name}</th>
              <td>{roleLabel(member.role)}</td>
              <td>
                <span className={`pill pill--${member.twoFactor ? 'ok' : 'bad'}`}>
                  {member.twoFactor ? 'On' : 'Not set up'}
                </span>
              </td>
              <td>{formatAuditTime(member.lastActiveAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What each role can open, read straight from the access rules the API enforces. */
export function RoleTable() {
  return (
    <div className="panel table-scroll">
      <table>
        <caption>What each role can open</caption>
        <thead>
          <tr>
            <th scope="col">Role</th>
            <th scope="col">For</th>
            <th scope="col">Modules</th>
          </tr>
        </thead>
        <tbody>
          {staffRoles.map((role) => (
            <tr key={role.key}>
              <th scope="row">{role.label}</th>
              <td>{role.summary}</td>
              <td>
                {adminModules
                  .filter((module) =>
                    (rolePermissions[role.key] as readonly string[]).includes(module.permission),
                  )
                  .map((module) => module.label)
                  .join(', ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const sources = { code: 'Set in code', environment: 'Set by the environment' } as const;

export function SettingsGroups({ settings }: { settings: PlatformSettings }) {
  return (
    <>
      {settings.groups.map((group) => (
        <div className="panel table-scroll" key={group.heading}>
          <table>
            <caption>{group.heading}</caption>
            <thead>
              <tr>
                <th scope="col">Setting</th>
                <th scope="col">Value</th>
                <th scope="col">Where it is set</th>
              </tr>
            </thead>
            <tbody>
              {group.settings.map((setting) => (
                <tr key={setting.label}>
                  <th scope="row">{setting.label}</th>
                  <td>{setting.value}</td>
                  <td>{sources[setting.source]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
