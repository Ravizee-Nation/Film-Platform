import type { ReactNode } from 'react';

export interface ControlProps {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
}

/**
 * A labelled control with optional help and error text. The label holds only its
 * own words, so the control's name stays short; help and error are linked as its
 * description instead.
 */
export function Field({
  id,
  label,
  help,
  error,
  announceError = false,
  children,
}: {
  id: string;
  label: string;
  help?: ReactNode;
  error?: string;
  /** Announce the error at once. Leave off inside a form that has its own error summary. */
  announceError?: boolean;
  children: (control: ControlProps) => ReactNode;
}) {
  const described = [help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {help ? (
        <span className="muted small" id={`${id}-help`}>
          {help}
        </span>
      ) : null}
      {children({
        id,
        'aria-describedby': described.length > 0 ? described.join(' ') : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {error ? (
        <span className="field-error" id={`${id}-error`} role={announceError ? 'alert' : undefined}>
          {error}
        </span>
      ) : null}
    </div>
  );
}
