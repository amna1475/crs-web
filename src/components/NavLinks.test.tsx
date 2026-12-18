import { render, screen } from '@testing-library/react';
import NavLinks from './NavLinks';

let pathname = '/';
jest.mock('next/navigation', () => ({ usePathname: () => pathname }));

describe('NavLinks', () => {
  test('marks only the current page with aria-current', () => {
    pathname = '/courses';
    render(<NavLinks />);
    expect(screen.getByRole('link', { name: 'Courses' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  test('Home is active only on the root path', () => {
    pathname = '/';
    render(<NavLinks />);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Courses' })).not.toHaveAttribute('aria-current');
  });
});
