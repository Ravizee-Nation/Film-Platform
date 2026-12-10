import { adminModules, staffPermissions } from '@film/domain';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FailureState, Message } from '../../components/States';
import { staffApi } from '../../lib/api';
import { moduleSummaries } from '../../lib/modules';

type Props = { params: Promise<{ module: string }> };
const find = (segment: string) => adminModules.find((module) => module.path === `/${segment}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: find((await params).module)?.label ?? 'Not found' };
}

/** Modules that are designed but not built: an honest planned state, still permission-aware. */
export default async function PlannedModulePage({ params }: Props) {
  const module = find((await params).module);
  if (!module) notFound();
  const me = await (await staffApi()).me();
  const title = (
    <header className="page-header">
      <h1>{module.label}</h1>
    </header>
  );
  if (!me.ok)
    return (
      <>
        {title}
        <FailureState reason={me.reason} what={module.label.toLowerCase()} />
      </>
    );
  const allowed =
    (staffPermissions as readonly string[]).includes(module.permission) &&
    me.data.permissions.includes(module.permission);
  if (!allowed)
    return (
      <>
        {title}
        <FailureState reason="forbidden" what={module.label.toLowerCase()} />
      </>
    );
  return (
    <>
      {title}
      <Message title="Planned: not built yet">
        <p>{moduleSummaries[module.key]}</p>
        <p className="muted">
          This module is designed in the blueprint. Its screens and data arrive in a later slice;
          nothing here is functional yet.
        </p>
      </Message>
    </>
  );
}
