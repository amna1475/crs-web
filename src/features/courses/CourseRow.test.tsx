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

describe('CourseRow states', () => {
  test('busy disables Register even when seats remain', () => {
    renderRow({ enrolled: 10, busy: true });
    expect(screen.getByRole('button', { name: /register/i })).toBeDisabled();
  });

  test('labels availability: Open, Filling up, Full', () => {
    const { unmount } = renderRow({ enrolled: 10 });
    expect(screen.getByText('Open')).toBeInTheDocument();
    unmount();
    const second = renderRow({ enrolled: 38 });
    expect(screen.getByText('Filling up')).toBeInTheDocument();
    second.unmount();
    renderRow({ enrolled: 40 });
    expect(screen.getByText('Full')).toBeInTheDocument();
  });

  test('never shows negative seats when overbooked', () => {
    renderRow({ enrolled: 45 });
    expect(screen.getByText('0 seats left')).toBeInTheDocument();
  });
});
