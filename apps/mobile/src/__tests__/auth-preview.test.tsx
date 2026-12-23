// Slice 22: the descriptive sign-in walkthrough on the phone.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AuthPreviewScreen } from '../screens/AuthPreviewScreen';

describe('AuthPreviewScreen', () => {
  it('walks through registration without a single field, then offers sign-in', async () => {
    await render(<AuthPreviewScreen />);
    expect(screen.getByText(/it is not a working form/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Create an account' })).toBeOnTheScreen();
    expect(screen.getByText(/No password is asked for here/)).toBeOnTheScreen();
    for (const title of ['Age and terms', 'Check your email', 'Set your password']) {
      expect(JSON.stringify(screen.toJSON())).not.toContain('TextInput');
      await fireEvent.press(screen.getByRole('button', { name: 'Next step' }));
      expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    }
    expect(screen.getByTestId('auth-step-count')).toHaveTextContent('Step 4 of 4');
    expect(screen.queryByRole('button', { name: 'Next step' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Next step' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'See signing in and recovering access' }),
    );
    expect(screen.getByRole('header', { name: 'Sign in' })).toBeOnTheScreen();
    expect(screen.getByTestId('auth-step-count')).toHaveTextContent('Step 1 of 5');
  });

  it('says Apple and Google are not verified', async () => {
    await render(<AuthPreviewScreen initialJourney="sign-in" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByTestId('auth-step-open')).toHaveTextContent(/Still open: Not verified\./);
    expect(screen.getByText(/An independent security review/)).toBeOnTheScreen();
  });
});
