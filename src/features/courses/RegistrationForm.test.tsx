import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegistrationForm from './RegistrationForm';

describe('RegistrationForm', () => {
  test('rejects a bad registration number', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    render(<RegistrationForm onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/registration number/i), 'bad');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/format: fa23-bcs-045/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('accepts a valid registration number and clears the error', async () => {
    const onSubmit = jest.fn();
    const user = userEvent.setup();
    render(<RegistrationForm onSubmit={onSubmit} />);
    const input = screen.getByLabelText(/registration number/i);

    await user.type(input, 'bad');
    await user.click(screen.getByRole('button', { name: /register/i }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'fa23-bcs-045');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledWith('FA23-BCS-045');
  });
});
