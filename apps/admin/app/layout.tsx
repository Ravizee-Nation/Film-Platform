import { cssVariables } from '@film/ui';
import { staffRoles } from '@film/domain';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AdminNav } from '../components/AdminNav';
import { PreviewBar } from '../components/PreviewBar';
import { previewEnabled, previewRole, staffApi } from '../lib/api';
import { builtModules } from '../lib/modules';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Agency Admin', template: '%s · Agency Admin' },
  description: 'Ravizee Nation Agency administration.',
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await (await staffApi()).me();
  const staff = me.ok ? me.data : null;
  const role = staff ? staffRoles.find((item) => item.key === staff.role)?.label : undefined;
  return (
    <html lang="en">
      <head>
        <style>{cssVariables()}</style>
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {previewEnabled() ? <PreviewBar current={await previewRole()} /> : null}
        <div className="frame">
          <aside className="sidebar">
            <Link href="/" className="brand">
              Agency Admin
            </Link>
            {staff ? (
              <>
                <p className="who">
                  {staff.name}
                  <br />
                  <span>{role}</span>
                </p>
                <AdminNav permissions={staff.permissions} built={builtModules} />
              </>
            ) : (
              <p className="who">
                <span>Not signed in</span>
              </p>
            )}
          </aside>
          <main id="main" tabIndex={-1}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
