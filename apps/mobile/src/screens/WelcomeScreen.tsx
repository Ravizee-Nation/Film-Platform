import { useRouter } from 'expo-router';
import { Button, Card, Heading, Screen, Text } from '../components';

const audiences = [
  {
    title: 'Creative professionals',
    text: 'Actors, musicians, performers, writers, directors, filmmakers and crew build a professional profile, show their work on their own terms, and find casting calls, jobs and collaborators.',
  },
  {
    title: 'Studios and industry partners',
    text: 'Verified studios, casting teams, production companies and agencies will publish opportunities, find talent and review applications.',
  },
  {
    title: 'Investors and sponsors',
    text: 'Approved investors and sponsors will discover projects and request introductions. The platform does not handle investments or payments.',
  },
];

/** What the platform is and who it is for, with the ways in that exist today. */
export function WelcomeScreen() {
  const router = useRouter();
  return (
    <Screen testID="welcome">
      <Heading level="title">A professional network for the entertainment industry</Heading>
      <Text muted>
        Build your professional identity, show your work, and find the opportunities and people that
        move a career or a project forward. Operated by Ravizee Nation Agency.
      </Text>
      <Text variant="small" muted>
        This is a preview. Accounts are not open yet, so there is no sign-in, and the people,
        organizations and listings shown are fictional examples.
      </Text>
      {audiences.map((audience) => (
        <Card key={audience.title}>
          <Heading level="heading">{audience.title}</Heading>
          <Text>{audience.text}</Text>
        </Card>
      ))}
      <Button label="Set up your profile" onPress={() => router.push('/onboarding')} />
      <Button
        variant="secondary"
        label="See how sign-in will work"
        onPress={() => router.push('/auth-preview/register')}
      />
      <Button
        variant="secondary"
        label="Browse opportunities"
        onPress={() => router.push('/opportunities')}
      />
    </Screen>
  );
}
