import { expect } from '@playwright/test';

export class WhatsAppContactsPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Whatsapp Contacts', exact: true });
    this.addContactButton = page.getByRole('button', { name: 'Add Contact', exact: true });
    this.refreshButton = page.getByRole('button', { name: 'Refresh', exact: true });
    this.importButton = page.getByRole('button', { name: 'Import-Excel', exact: true });
    this.deleteAllButton = page.getByRole('button', { name: 'Delete All', exact: true });
    this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    this.firstNameInput = page.getByRole('textbox', { name: 'First Name', exact: true });
    this.lastNameInput = page.getByRole('textbox', { name: 'Last Name', exact: true });
    this.mobileInput = page.getByRole('textbox', { name: 'Mobile Number', exact: true });
    this.emailInput = page.getByRole('textbox', { name: 'Email', exact: true });
    this.importExcelPanel = page.getByRole('tabpanel', { name: 'Import Excel' });
    this.importMapperPanel = page.getByRole('tabpanel', { name: 'XL Mapper' });
    this.countrySelect = page.getByRole('combobox', { name: /^Country/ });
    this.languageSelect = page.getByRole('combobox', { name: /^Language Code/ });
    this.contactGroupSelect = page.getByRole('combobox', { name: /^Contact Group/ });
  }

  async open() {
    await this.page.goto('/whatsAppContact', { waitUntil: 'domcontentloaded' });
    await expect(this.heading).toBeVisible();
  }

  async openAddContact() {
    await this.addContactButton.click();
    await expect(this.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(this.firstNameInput).toBeVisible();
  }

  async selectOption(select, optionName) {
    await select.click();
    await this.page.getByRole('option', { name: optionName, exact: true }).first().click();
  }

  async fillContact({ firstName, lastName, mobile, email, language, group, country = 'India' }) {
    if (firstName) await this.firstNameInput.fill(firstName);
    if (lastName) await this.lastNameInput.fill(lastName);
    if (country) await this.selectOption(this.countrySelect, country);
    if (mobile) await this.mobileInput.fill(mobile);
    if (language) await this.selectOption(this.languageSelect, language);
    if (email) await this.emailInput.fill(email);
    if (group) {
      await this.selectOption(this.contactGroupSelect, group);
      await this.page.keyboard.press('Escape');
      await expect(this.page.locator('.cdk-overlay-backdrop-showing')).toHaveCount(0);
    }
  }

  async saveContact() {
    await this.saveButton.click();
  }

  rowForMobile(mobile) {
    return this.page.getByRole('row').filter({ hasText: mobile });
  }

  async deleteContactByMobile(mobile) {
    await this.open();
    const row = this.rowForMobile(mobile);
    let remaining = await row.count();
    while (remaining > 0) {
      await row.first().getByRole('button', { name: 'Delete', exact: true }).click();
      const dialog = this.page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'OK', exact: true }).click();
      remaining -= 1;
      await expect(row).toHaveCount(remaining);
    }
  }

  async goBackFromAddContact() {
    await this.page.locator('button').filter({ hasText: 'keyboard_arrow_left' }).click();
    await expect(this.heading).toBeVisible();
  }

  async openImport() {
    await this.importButton.click();
    await expect(this.page).toHaveURL(/\/whatsAppContact\/import-xl\/?$/);
    await expect(this.importExcelPanel).toBeVisible();
  }

  async cancelConfirmation() {
    const dialog = this.page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }

  async confirmAction() {
    const dialog = this.page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'OK', exact: true }).click();
  }
}
