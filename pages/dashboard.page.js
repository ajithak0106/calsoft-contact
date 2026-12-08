import { expect } from '@playwright/test';

export class DashboardPage {
  constructor(page) {
    this.page = page;
    this.dashboardNavigation = page
      .locator('calsoft-vertical-navigation')
      .getByText('DashBoard', { exact: true });
    this.dashboardSelector = page.getByRole('button', { name: 'My Dashboard' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/dashboard\/?$/);
    await expect(this.dashboardNavigation).toBeVisible();
    await expect(this.dashboardSelector).toBeVisible();
  }
}
