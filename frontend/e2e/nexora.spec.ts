import { expect, test } from '@playwright/test';

test.describe('NEXORA Critical Enterprise Flows', () => {
  test('renders login screen and navigates to registration', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign in to NEXORA')).toBeVisible();
    await page.getByRole('link', { name: /create an enterprise workspace/i }).click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByText('Create your account')).toBeVisible();
  });

  test('can authenticate with seeded demo credentials and view dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /fill demo credentials/i }).click();
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Executive Telemetry')).toBeVisible();
  });
});
