import { describe, expect, it } from 'vitest';
import { authJourneys, authPreview, authPreviewStep } from './auth-preview';

describe('the sign-in walkthrough', () => {
  it('covers every sign-in screen in the blueprint', () => {
    const screens = new Set(
      authJourneys.flatMap((journey) => authPreview[journey].map((s) => s.screen)),
    );
    expect([...screens].sort()).toEqual([
      'AUTH-01',
      'AUTH-02',
      'AUTH-03',
      'AUTH-04',
      'AUTH-05',
      'AUTH-06',
      'AUTH-07',
    ]);
  });

  it('never asks for a password before the address is confirmed', () => {
    const steps = authPreview.register;
    const firstPassword = steps.findIndex((step) =>
      step.asks.some((ask) => ask.label === 'Password'),
    );
    const checkEmail = steps.findIndex((step) => step.screen === 'AUTH-02');
    expect(checkEmail).toBeGreaterThan(-1);
    expect(firstPassword).toBeGreaterThan(checkEmail);
  });

  it('marks Apple and Google as not verified', () => {
    const social = authPreview['sign-in'].find((step) => step.screen === 'AUTH-06')!;
    expect(social.open).toMatch(/^Not verified\./);
  });

  it('clamps the step and treats anything unreadable as the first', () => {
    expect(authPreviewStep('register', '1')).toMatchObject({
      position: 1,
      previous: null,
      next: 2,
      total: 4,
    });
    expect(authPreviewStep('register', '4')).toMatchObject({
      position: 4,
      previous: 3,
      next: null,
    });
    expect(authPreviewStep('register', '99').position).toBe(4);
    expect(authPreviewStep('register', '-3').position).toBe(1);
    expect(authPreviewStep('sign-in', 'abc').position).toBe(1);
    expect(authPreviewStep('sign-in', undefined).position).toBe(1);
    expect(authPreviewStep('sign-in', ['2', '3']).position).toBe(2);
  });
});
