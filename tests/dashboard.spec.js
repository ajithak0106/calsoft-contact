import { test } from '@playwright/test';
import { DashboardPage } from '../pages/dashboard.page.js';
import { LoginPage } from '../pages/login.page.js';

const email = process.env.FLOWZO_TEST_EMAIL;
const password = process.env.FLOWZO_TEST_PASSWORD;

test('signs in and loads the admin dashboard', async ({ page }) => {
  test.skip(
    !email || !password,
    'Set FLOWZO_TEST_EMAIL and FLOWZO_TEST_PASSWORD to run the authenticated dashboard check.',
  );

  const loginPage = new LoginPage(page);
  const dashboardPage = new DashboardPage(page);

  await loginPage.goto();
  await loginPage.signIn(email, password);

  if (/\/subscription\/plan-selection/.test(page.url())) {
    test.skip(
      true,
      'The test account has an expired trial or no active product subscription.',
    );
  }

  await dashboardPage.expectLoaded();
});
