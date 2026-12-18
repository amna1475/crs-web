import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CourseRow from './CourseRow';

// <tr> must live inside a table to be valid DOM
const renderRow = (props: Partial<React.ComponentProps<typeof CourseRow>> = {}) =>
  render(
    <table>
      <tbody>
        <CourseRow code="CSC337" title="Advanced Web" enrolled={40} capacity={40} onRegister={jest.fn()} {...props} />
      </tbody>
    </table>,
  );

describe('CourseRow', () => {
  test('shows seats left and disables Register when full', () => {
    renderRow();
    expect(screen.getByText('0 seats left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register/i })).toBeDisabled();
  });

  test('enables Register and reports the course code when seats remain', async () => {
    const onRegister = jest.fn();
    renderRow({ enrolled: 10, onRegister });
    expect(screen.getByText('30 seats left')).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('button', { name: /register/i }));
    expect(onRegister).toHaveBeenCalledWith('CSC337');
  });
});
