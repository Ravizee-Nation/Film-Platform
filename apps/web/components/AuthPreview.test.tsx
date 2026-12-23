// Slice 22: the descriptive sign-in walkthrough.
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AccountsNotOpen } from './AccountsNotOpen';
import { AuthPreview } from './AuthPreview';

describe('AuthPreview', () => {
  it('describes the first registration screen: an address only, and no password', () => {
    render(<AuthPreview journey="register" position="1" />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Creating an account: how it will work' }),
    ).toBeVisible();
    expect(screen.getAllByRole('note')[0]).toHaveTextContent('not a working form');
    expect(screen.getByRole('heading', { level: 2, name: 'Create an account' })).toBeVisible();
    expect(screen.getByText('Email address')).toBeVisible();
    expect(screen.getByText('Nothing else. No password is asked for here.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Next step' })).toHaveAttribute(
      'href',
      '/sign-up/preview?step=2',
    );
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('has nothing to type into or press on any step of either journey', () => {
    for (const [journey, total] of [
      ['register', 4],
      ['sign-in', 5],
    ] as const) {
      for (let position = 1; position <= total; position += 1) {
        const view = render(<AuthPreview journey={journey} position={String(position)} />);
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
        expect(view.container.querySelector('input, form, select, textarea')).toBeNull();
        expect(screen.getByText(`Step ${position} of ${total}`)).toBeVisible();
        view.unmount();
      }
    }
  });

  it('marks the current step, and says Apple and Google are not verified', () => {
    render(<AuthPreview journey="sign-in" position="2" />);
    const steps = within(screen.getByRole('navigation', { name: 'Steps' })).getAllByRole('link');
    expect(steps.map((link) => link.textContent)).toEqual([
      '1. Sign in',
      '2. Continue with Apple or Google',
      '3. Forgot password',
      '4. Check your email',
      '5. Set your password',
    ]);
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(
      screen.getByText(/Not verified\. The Apple and Google tests have not been run/),
    ).toBeVisible();
    expect(screen.getByText('Nothing. This screen has no fields.')).toBeVisible();
  });

  it('ends by offering the other journey, and lists what is outstanding', () => {
    render(<AuthPreview journey="register" position="99" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Set your password' })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'See signing in and recovering access' }),
    ).toHaveAttribute('href', '/sign-in/preview');
    expect(screen.getByText('An independent security review.')).toBeVisible();
  });
});

describe('AccountsNotOpen', () => {
  it('links to the walkthrough for its own journey', () => {
    render(<AccountsNotOpen mode="sign-in" />);
    expect(screen.getByRole('link', { name: 'See each screen, step by step' })).toHaveAttribute(
      'href',
      '/sign-in/preview',
    );
  });
});
