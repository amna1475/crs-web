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

  await expect(page.getByRole('alert')).toContainText(/invalid email or password/i);
  await expect(page).toHaveURL(/\/login/);
});
