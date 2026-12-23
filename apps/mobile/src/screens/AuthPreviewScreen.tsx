import {
  authJourneyTitles,
  authOutstanding,
  authPreviewStep,
  type AuthJourney,
} from '@film/domain';
import { useState } from 'react';
import { Button, Card, DemoNotice, Heading, Screen, Text } from '../components';

/**
 * The sign-in walkthrough on the phone. It describes each screen; it has no fields,
 * so nothing can be typed and nothing is collected. The only buttons move between
 * the descriptions.
 */
export function AuthPreviewScreen({
  initialJourney = 'register',
}: {
  initialJourney?: AuthJourney;
}) {
  const [journey, setJourney] = useState<AuthJourney>(initialJourney);
  const [at, setAt] = useState(1);
  const { step, position, total, previous, next } = authPreviewStep(journey, at);
  const other: AuthJourney = journey === 'register' ? 'sign-in' : 'register';
  return (
    <Screen testID="auth-preview">
      <DemoNotice text="Accounts are not open yet. This describes each screen; it is not a working form. You cannot type an address or a password here, and nothing is collected or sent." />
      <Heading level="title">{authJourneyTitles[journey]}</Heading>
      <Card>
        <Text variant="small" muted testID="auth-step-count">
          Step {position} of {total}
        </Text>
        <Heading level="heading">{step.title}</Heading>
        <Text style={{ fontWeight: '600' }}>What you are asked for</Text>
        {step.asks.length === 0 ? <Text muted>Nothing. This screen has no fields.</Text> : null}
        {step.asks.map((ask) => (
          <Text key={ask.label}>
            {ask.label}: <Text muted>{ask.rule}</Text>
          </Text>
        ))}
        <Text style={{ fontWeight: '600' }}>What you do</Text>
        <Text>
          {step.action}. {step.then}
        </Text>
        <Text style={{ fontWeight: '600' }}>How this screen protects you</Text>
        {step.protections.map((protection) => (
          <Text key={protection}>• {protection}</Text>
        ))}
        {step.open ? <Text testID="auth-step-open">Still open: {step.open}</Text> : null}
        {next ? <Button label="Next step" onPress={() => setAt(next)} /> : null}
        {previous ? (
          <Button variant="secondary" label="Back" onPress={() => setAt(previous)} />
        ) : null}
        {next ? null : (
          <Button
            label={`See ${authJourneyTitles[other].toLowerCase()}`}
            onPress={() => {
              setJourney(other);
              setAt(1);
            }}
          />
        )}
      </Card>
      <Card>
        <Heading level="heading">Before this becomes real</Heading>
        {authOutstanding.map((item) => (
          <Text key={item}>• {item}</Text>
        ))}
      </Card>
    </Screen>
  );
}
