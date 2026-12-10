'use client';

import { modulesFor, type AdminModule } from '@film/domain';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Sidebar: only modules the role has permission for, grouped. The API enforces the same rule. */
export function AdminNav({
  permissions,
  built,
}: {
  permissions: readonly string[];
  built: readonly string[];
}) {
  const pathname = usePathname() ?? '/';
  const modules = modulesFor(permissions);
  const groups = [...new Set(modules.map((module) => module.group))];
  const isCurrent = (module: AdminModule) =>
    module.path === '/'
      ? pathname === '/'
      : pathname === module.path || pathname.startsWith(`${module.path}/`);
  return (
    <nav aria-label="Admin" className="admin-nav">
      {groups.map((group) => (
        <div key={group}>
          <h2 id={`nav-${group}`}>{group}</h2>
          <ul aria-labelledby={`nav-${group}`}>
            {modules
              .filter((module) => module.group === group)
              .map((module) => (
                <li key={module.key}>
                  <Link href={module.path} aria-current={isCurrent(module) ? 'page' : undefined}>
                    {module.label}
                    {built.includes(module.key) ? null : <span className="tag">Planned</span>}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
