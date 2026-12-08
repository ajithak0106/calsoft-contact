import { expect } from '@playwright/test';

export class DashboardPage {
  constructor(page) {
    this.page = page;
    this.dashboardNavigation = page
      .locator('calsoft-vertical-navigation')
      .getByText('DashBoard', { exact: true });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/dashboard\/?$/, { timeout: 30_000 });
    await expect(this.dashboardNavigation).toBeVisible({ timeout: 30_000 });
  }
}
