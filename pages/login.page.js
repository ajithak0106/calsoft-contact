import { expect } from '@playwright/test';

export class LoginPage {
  constructor(page) {
    this.page = page;
    this.emailInput = page.getByRole('textbox', { name: 'Email or PhoneNumber' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.signInButton = page.getByRole('button', { name: 'Sign In', exact: true });
  }

  async goto() {
    await this.page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
  }

  async signIn(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
    await expect(this.page).toHaveURL(
      /\/(?:dashboard\/?|subscription\/plan-selection)/,
      { timeout: 30_000 },
    );
  }
}
