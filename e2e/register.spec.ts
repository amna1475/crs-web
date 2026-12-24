import { test, expect } from '@playwright/test';

// Each test starts from seeded state (needs the server to run with E2E=1, see playwright.config.ts)
test.beforeEach(async ({ request }) => {
  const res = await request.post('/api/reset');
  expect(res.ok()).toBeTruthy();
});

test('student signs in and registers for a course', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ali@example.com');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);

  await page.goto('/courses');
  await page.getByRole('row', { name: /CSC336/ }).getByRole('button', { name: /register/i }).click();
  await expect(page.getByRole('status')).toContainText(/registered/i);
});

test('wrong password shows an error and stays on /login', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ali@example.com');
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toContainText(/invalid email or password/i);
  await expect(page).toHaveURL(/\/login/);
});

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ali@example.com');
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);
}

test('dashboard redirects to /login when signed out', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('a full course cannot be registered for', async ({ page }) => {
  await signIn(page);
  await page.goto('/courses');
  const row = page.getByRole('row', { name: /CSC337/ });
  await expect(row.getByText('0 seats left')).toBeVisible();
  await expect(row.getByRole('button', { name: /register/i })).toBeDisabled();
});

test('registering twice shows an already-registered message', async ({ page }) => {
  await signIn(page);
  await page.goto('/courses');
  const register = page.getByRole('row', { name: /CSC336/ }).getByRole('button', { name: /register/i });
  await register.click();
  await expect(page.getByRole('status')).toContainText(/registered for CSC336/i);
  await register.click();
  await expect(page.getByRole('status')).toContainText(/already registered/i);
});

test('courses cannot be reached while signed out', async ({ page, request }) => {
  await page.goto('/login');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Courses' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  expect((await request.get('/api/courses')).status()).toBe(401);
});

test('sign out returns to /login and protects the dashboard again', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('navigation marks the current page', async ({ page }) => {
  await signIn(page);
  await page.goto('/courses');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Courses' })).toHaveAttribute('aria-current', 'page');
});
