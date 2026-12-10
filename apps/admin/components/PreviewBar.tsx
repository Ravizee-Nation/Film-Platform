import { staffRoles } from '@film/domain';
import { choosePreviewRole } from '../lib/actions';

/** Preview mode notice and role picker. Never rendered unless preview mode is on. */
export function PreviewBar({ current }: { current?: string }) {
  return (
    <div className="preview-bar" role="region" aria-label="Preview mode">
      <p>
        <strong>Preview mode.</strong> Staff sign-in is not built yet, so this is not secured. It
        works only in local and test environments.
      </p>
      <form action={choosePreviewRole}>
        <label htmlFor="preview-role">View as</label>
        <select id="preview-role" name="role" defaultValue={current ?? ''}>
          <option value="">No staff identity</option>
          {staffRoles.map((role) => (
            <option key={role.key} value={role.key}>
              {role.label}
            </option>
          ))}
        </select>
        <button type="submit" className="button button--small">
          Switch
        </button>
      </form>
    </div>
  );
}
