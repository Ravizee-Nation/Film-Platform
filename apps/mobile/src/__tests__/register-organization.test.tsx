// Slice 23: a draft organization registration on the phone.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { RegisterOrganizationScreen } from '../screens/RegisterOrganizationScreen';

describe('RegisterOrganizationScreen', () => {
  it('lists what is missing and never pre-ticks the authorization', async () => {
    await render(<RegisterOrganizationScreen />);
    expect(screen.getByText(/no organization is created/)).toBeOnTheScreen();
    expect(
      screen.getByRole('checkbox', { name: 'I am authorized to act for this organization.' }),
    ).not.toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my draft' }));
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('5 things need attention'),
    );
    expect(screen.queryByTestId('register-result')).toBeNull();
  });

  it('a complete draft is checked, and says nothing was sent', async () => {
    await render(<RegisterOrganizationScreen />);
    await fireEvent.changeText(screen.getByLabelText('Organization name'), 'Tideline Pictures');
    await fireEvent.changeText(screen.getByLabelText('City'), 'Bristol');
    await fireEvent.changeText(
      screen.getByLabelText('What the organization does'),
      'An independent company making short documentaries.',
    );
    await fireEvent.changeText(screen.getByLabelText('Your role there'), 'Producer');
    await fireEvent.changeText(screen.getByLabelText('Website (optional)'), 'tideline.example');
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'I am authorized to act for this organization.' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Check my draft' }));
    expect(
      screen.getAllByText(/Enter a full web address starting with https/).length,
    ).toBeGreaterThan(0);
    await fireEvent.changeText(screen.getByLabelText('Website (optional)'), '');
    await fireEvent.press(screen.getByRole('button', { name: 'Check my draft' }));
    expect(screen.getByTestId('register-result')).toHaveTextContent(/^Nothing was sent\./);
    expect(screen.getByText(/Verified organizations can publish/)).toBeOnTheScreen();
  });
});
