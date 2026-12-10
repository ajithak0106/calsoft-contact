import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/dashboard.page.js';
import { LoginPage } from '../pages/login.page.js';
import { WhatsAppContactsPage } from '../pages/whatsapp-contacts.page.js';

const email = process.env.FLOWZO_TEST_EMAIL;
const password = process.env.FLOWZO_TEST_PASSWORD;
const allowWrites = process.env.FLOWZO_ALLOW_CONTACT_WRITES === '1';
const allowDeletes = process.env.FLOWZO_ALLOW_CONTACT_DELETIONS === '1';
const allowImports = process.env.FLOWZO_ALLOW_CONTACT_IMPORTS === '1';

function uniqueMobileNumber() {
  return `7${String(Math.floor(Math.random() * 1_000_000_000)).padStart(9, '0')}`;
}

async function createContact(page, contacts, fields = {}) {
  const mobile = fields.mobile || uniqueMobileNumber();
  await contacts.openAddContact();
  await contacts.fillContact({ ...fields, mobile });
  await contacts.saveContact();
  await expect(contacts.rowForMobile(mobile)).toBeVisible();
  return mobile;
}

async function selectFirstContact(contacts) {
  const row = contacts.page.getByRole('row').nth(1);
  await row.locator('mat-checkbox').click();
  return row;
}

test.describe('WhatsApp Contact regression - WA_CONTACT_001 to WA_CONTACT_052', () => {
  test.skip(
    !email || !password,
    'Set FLOWZO_TEST_EMAIL and FLOWZO_TEST_PASSWORD to run these tests.',
  );
  test.setTimeout(60_000);

  let contacts;
  let context;
  let page;
  let mobilesToClean;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(90_000);
    context = await browser.newContext();
    page = await context.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.signIn(email, password);

    if (/\/subscription\/plan-selection/.test(page.url())) {
      test.skip(
        true,
        'WhatsApp Contact tests require an active WhatsApp subscription for the test account.',
      );
    }

    await new DashboardPage(page).expectLoaded();

    await page.goto('/whatsAppContact', { waitUntil: 'domcontentloaded' });
    const trialExpired = await page.getByText('Your trial has expired', { exact: false }).isVisible();
    test.skip(
      trialExpired,
      'WhatsApp Contact tests require an active WhatsApp subscription for the test account.',
    );
    await expect(new WhatsAppContactsPage(page).heading).toBeVisible({ timeout: 30_000 });
  });

  test.beforeEach(async () => {
    mobilesToClean = [];
    contacts = new WhatsAppContactsPage(page);
    await contacts.open();
  });

  test.afterEach(async () => {
    if (!mobilesToClean.length) return;
    const contactPage = new WhatsAppContactsPage(page);
    for (const mobile of mobilesToClean) {
      await contactPage.deleteContactByMobile(mobile);
    }
  });

  test.afterAll(async () => {
    if (context) await context.close();
  });
  test('WA_CONTACT_001 - contacts page loads successfully', async () => {
    await expect(contacts.heading).toBeVisible();
  });

  test('WA_CONTACT_002 - contacts heading is visible', async () => {
    await expect(contacts.heading).toHaveText('Whatsapp Contacts');
  });

  test('WA_CONTACT_003 - Add Contact opens the add form', async () => {
    await contacts.openAddContact();
    await expect(contacts.page.getByText('Add Contact', { exact: true }).first()).toBeVisible();
  });

  test('WA_CONTACT_004 - add form exposes all listed fields', async () => {
    await contacts.openAddContact();
    for (const field of [
      contacts.firstNameInput,
      contacts.lastNameInput,
      contacts.countrySelect,
      contacts.mobileInput,
      contacts.languageSelect,
      contacts.emailInput,
      contacts.contactGroupSelect,
    ]) {
      await expect(field).toBeVisible();
    }
  });

  test('WA_CONTACT_005 - create contact with valid mandatory data', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await createContact(page, contacts, { mobile });
  });

  test('WA_CONTACT_006 - create contact with first name', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, { mobile, firstName: 'Regression' });
    await expect(row).toContainText('Regression');
  });

  test('WA_CONTACT_007 - create contact with last name', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, { mobile, lastName: 'ContactTest' });
    await expect(row).toContainText('ContactTest');
  });

  test('WA_CONTACT_008 - create contact with first and last name', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, {
      mobile,
      firstName: 'Regression',
      lastName: 'ContactTest',
    });
    await expect(row).toContainText('Regression');
    await expect(row).toContainText('ContactTest');
  });

  test('WA_CONTACT_009 - mobile number is required', async () => {
    await contacts.openAddContact();
    await contacts.saveContact();
    await expect(contacts.page.getByText('Please fill out this field.', { exact: true })).toBeVisible();
  });

  test('WA_CONTACT_010 - valid mobile number is accepted by the field', async () => {
    await contacts.openAddContact();
    const mobile = uniqueMobileNumber();
    await contacts.mobileInput.fill(mobile);
    await expect(contacts.mobileInput).toHaveValue(mobile);
  });

  test('WA_CONTACT_011 - alphabetic mobile input is rejected or validated', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to submit invalid test data.');
    const invalidMobile = 'abcdefghij';
    mobilesToClean.push(invalidMobile);
    await contacts.openAddContact();
    await contacts.countrySelect.click();
    await contacts.page.getByRole('option', { name: 'India', exact: true }).click();
    await contacts.mobileInput.fill(invalidMobile);
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(
      contacts.page.getByText(/Please fill out this field|invalid|valid.*(mobile|phone|number)|(mobile|phone|number).*valid|digits/i).last(),
    ).toBeVisible();
  });

  test('WA_CONTACT_012 - special characters in mobile input are rejected or validated', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to submit invalid test data.');
    const invalidMobile = '@#$%^&*()';
    mobilesToClean.push(invalidMobile);
    await contacts.openAddContact();
    await contacts.countrySelect.click();
    await contacts.page.getByRole('option', { name: 'India', exact: true }).click();
    await contacts.mobileInput.fill(invalidMobile);
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(
      contacts.page.getByText(/Please fill out this field|invalid|valid.*(mobile|phone|number)|(mobile|phone|number).*valid|digits/i).last(),
    ).toBeVisible();
  });

  test('WA_CONTACT_013 - insufficient mobile digits show validation', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to submit invalid test data.');
    const invalidMobile = '12345';
    mobilesToClean.push(invalidMobile);
    await contacts.openAddContact();
    await contacts.countrySelect.click();
    await contacts.page.getByRole('option', { name: 'India', exact: true }).click();
    await contacts.mobileInput.fill(invalidMobile);
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(
      contacts.page.getByText(/Please fill out this field|invalid|valid.*(mobile|phone|number)|(mobile|phone|number).*valid|digits/i).last(),
    ).toBeVisible();
  });

  test('WA_CONTACT_014 - excessive mobile digits are limited', async () => {
    await contacts.openAddContact();
    await contacts.mobileInput.fill('123456789012345');
    await expect(contacts.mobileInput).toHaveValue('1234567890');
  });

  test('WA_CONTACT_015 - Country dropdown has available countries', async () => {
    await contacts.openAddContact();
    await contacts.countrySelect.click();
    await expect(contacts.page.getByRole('option', { name: 'India', exact: true })).toBeVisible();
  });

  test('WA_CONTACT_016 - country can be selected', async () => {
    await contacts.openAddContact();
    await contacts.selectOption(contacts.countrySelect, 'India');
    await expect(contacts.page.getByRole('combobox', { name: /Country India/ })).toBeVisible();
  });

  test('WA_CONTACT_017 - selected country code is stored with the mobile number', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to create and clean up a test contact.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await createContact(page, contacts, { mobile });
    await expect(contacts.rowForMobile(mobile)).toContainText(`91${mobile}`);
  });

  test('WA_CONTACT_018 - Language Code dropdown has available options', async () => {
    await contacts.openAddContact();
    await contacts.languageSelect.click();
    await expect(contacts.page.getByRole('option', { name: 'English (en)', exact: true })).toBeVisible();
  });

  test('WA_CONTACT_019 - Language Code can be selected', async () => {
    await contacts.openAddContact();
    await contacts.selectOption(contacts.languageSelect, 'English (en)');
    await expect(contacts.page.getByRole('combobox', { name: /Language Code English \(en\)/ })).toBeVisible();
  });

  test('WA_CONTACT_020 - save contact without a language code', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await contacts.openAddContact();
    await contacts.fillContact({ mobile, language: undefined });
    await contacts.saveContact();
    const row = contacts.rowForMobile(mobile);
    if (await row.count()) {
      await expect(row).toBeVisible();
    } else {
      await expect(contacts.page.getByText(/language/i).last()).toBeVisible();
    }
  });

  test('WA_CONTACT_021 - create contact with a valid email address', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, { mobile, email: `contact-${mobile}@example.com` });
    await expect(row).toContainText(`contact-${mobile}@example.com`);
  });

  test('WA_CONTACT_022 - invalid email address shows validation', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to submit invalid test data.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await contacts.openAddContact();
    await contacts.fillContact({ mobile, email: 'invalid-email' });
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(contacts.page.getByText(/invalid.*email|email.*valid|valid email|enter.*email/i).last()).toBeVisible();
  });

  test('WA_CONTACT_023 - email without a domain shows validation', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to submit invalid test data.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await contacts.openAddContact();
    await contacts.fillContact({ mobile, email: 'test@gmail' });
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(contacts.page.getByText(/invalid.*email|email.*valid|valid email|enter.*email/i).last()).toBeVisible();
  });

  test('WA_CONTACT_024 - Contact Group dropdown has options', async () => {
    await contacts.openAddContact();
    await contacts.contactGroupSelect.click();
    await expect(contacts.page.getByRole('option', { name: 'test', exact: true }).first()).toBeVisible();
  });

  test('WA_CONTACT_025 - create contact assigned to a group', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await contacts.openAddContact();
    await contacts.fillContact({ mobile, group: 'test' });
    await contacts.saveContact();
    await expect(contacts.rowForMobile(mobile)).toBeVisible();
  });

  test('WA_CONTACT_026 - create contact with all fields', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, {
      mobile,
      firstName: 'Regression',
      lastName: 'FullContact',
      email: `contact-${mobile}@example.com`,
      language: 'English (en)',
      group: 'test',
    });
    await expect(row).toContainText('Regression');
    await expect(row).toContainText('FullContact');
    await expect(row).toContainText(`contact-${mobile}@example.com`);
    await expect(row).toContainText(`91${mobile}`);
  });

  test('WA_CONTACT_027 - duplicate mobile number is rejected', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await createContact(page, contacts, { mobile });
    await contacts.openAddContact();
    await contacts.fillContact({ mobile });
    await contacts.saveContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/add-edit-contact\/0\/?$/);
    await expect(contacts.page.getByText(/already exists|duplicate/i).last()).toBeVisible();
  });

  test('WA_CONTACT_028 - Save creates a valid contact', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await createContact(page, contacts, { mobile });
  });

  test('WA_CONTACT_029 - empty form save displays required validation', async () => {
    await contacts.openAddContact();
    await contacts.saveContact();
    await expect(contacts.page.getByText('Please fill out this field.', { exact: true })).toBeVisible();
  });

  test('WA_CONTACT_030 - back button returns to the contacts list', async () => {
    await contacts.openAddContact();
    await contacts.goBackFromAddContact();
    await expect(contacts.page).toHaveURL(/\/whatsAppContact\/?$/);
  });

  test('WA_CONTACT_031 - newly created contact appears in the list', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await createContact(page, contacts, { mobile, firstName: 'NewContact' });
    await expect(contacts.rowForMobile(mobile)).toContainText('NewContact');
  });

  test('WA_CONTACT_032 - saved contact details match the list row', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to enable contact creation tests.');
    const mobile = uniqueMobileNumber();
    const emailAddress = `contact-${mobile}@example.com`;
    mobilesToClean.push(mobile);
    const row = contacts.rowForMobile(mobile);
    await createContact(page, contacts, {
      mobile,
      firstName: 'Saved',
      lastName: 'Details',
      email: emailAddress,
      language: 'English (en)',
    });
    await expect(row).toContainText('Saved');
    await expect(row).toContainText('Details');
    await expect(row).toContainText(emailAddress);
    await expect(row).toContainText(`91${mobile}`);
  });

  test('WA_CONTACT_033 - a contact row checkbox can be selected', async () => {
    const row = await selectFirstContact(contacts);
    await expect(row.getByRole('checkbox')).toBeChecked();
  });

  test('WA_CONTACT_034 - multiple contact checkboxes can be selected', async () => {
    const rows = contacts.page.getByRole('row');
    await rows.nth(1).locator('mat-checkbox').click();
    await rows.nth(2).locator('mat-checkbox').click();
    await expect(rows.nth(1).getByRole('checkbox')).toBeChecked();
    await expect(rows.nth(2).getByRole('checkbox')).toBeChecked();
  });

  test('WA_CONTACT_036 - Bulk actions menu opens', async () => {
    await selectFirstContact(contacts);
    await contacts.page.getByRole('button', { name: 'Bulk actions' }).click();
    await expect(contacts.page.getByText(/Delete Selected/i).last()).toBeVisible();
  });

  test('WA_CONTACT_037 - Filter panel opens', async () => {
    await contacts.page.getByRole('button', { name: 'Filter', exact: true }).click();
    await expect(contacts.page.getByText('Filters', { exact: true })).toBeVisible();
    await expect(contacts.page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
  });

  test('WA_CONTACT_038 - Filter by Columns shows available columns', async () => {
    await contacts.page.getByRole('button', { name: 'Filter by Columns', exact: true }).click();
    await expect(contacts.page.getByRole('heading', { name: 'Filter By Column' })).toBeVisible();
    await expect(
      contacts.page.getByRole('button', { name: 'WHATSAPP PHONE NUMBER', exact: true }),
    ).toBeVisible();
  });

  test('WA_CONTACT_039 - Delete All asks for confirmation and can be cancelled', async () => {
    await contacts.deleteAllButton.click();
    const dialog = contacts.page.getByRole('dialog');
    await expect(dialog).toContainText('Do you want to Delete All WhatsApp Contacts');
    await contacts.cancelConfirmation();
  });

  test.describe('Selected-contact deletion - guarded', () => {
    test.skip(
      !allowWrites || !allowDeletes,
      'Set FLOWZO_ALLOW_CONTACT_WRITES=1 and FLOWZO_ALLOW_CONTACT_DELETIONS=1 to enable deletion tests.',
    );

    test('WA_CONTACT_040 - delete the test-created selected contact after confirmation', async () => {
      const mobile = uniqueMobileNumber();
      mobilesToClean.push(mobile);
      await createContact(page, contacts, { mobile, firstName: 'DeleteMe' });
      const row = contacts.rowForMobile(mobile);
      await row.locator('mat-checkbox').click();
      await contacts.page.getByRole('button', { name: 'Bulk actions' }).click();
      await contacts.page.getByText(/Delete Selected/i).last().click();
      await contacts.confirmAction();
      await expect(row).toHaveCount(0);
      mobilesToClean = [];
    });
  });

  test('WA_CONTACT_041 - cancelling selected-contact deletion preserves the contact', async () => {
    const row = await selectFirstContact(contacts);
    const mobile = (await row.innerText()).match(/\b\d{10,15}\b/)?.[0];
    test.skip(!mobile, 'No visible contact phone number is available for this scenario.');
    await contacts.page.getByRole('button', { name: 'Bulk actions' }).click();
    await contacts.page.getByText(/Delete Selected/i).last().click();
    await contacts.cancelConfirmation();
    await expect(contacts.rowForMobile(mobile)).toBeVisible();
  });

  test('WA_CONTACT_042 - Refresh reloads the contacts list', async () => {
    await contacts.refreshButton.click();
    await expect(contacts.heading).toBeVisible();
  });

  test('WA_CONTACT_043 - Download Template starts a file download', async () => {
    const downloadPromise = contacts.page.waitForEvent('download');
    await contacts.page.getByText('Download Template', { exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/template|contact/i);
  });

  test('WA_CONTACT_044 - Import-Excel opens the import interface', async () => {
    await contacts.openImport();
    await expect(contacts.page.getByRole('button', { name: 'Choose File' })).toBeVisible();
    await expect(contacts.importExcelPanel.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
  });

  test.describe('Excel imports - guarded', () => {
    test.skip(!allowImports, 'Set FLOWZO_ALLOW_CONTACT_IMPORTS=1 to enable contact-import tests.');

    test('WA_CONTACT_045 - import valid contact Excel data', async () => {
      const file = process.env.FLOWZO_VALID_CONTACT_FILE;
      test.skip(!file, 'Set FLOWZO_VALID_CONTACT_FILE to an approved valid contact workbook.');
      await contacts.openImport();
      await contacts.page.locator('input[type="file"]').setInputFiles(file);
      await contacts.importExcelPanel.getByRole('button', { name: 'Upload', exact: true }).click();
      await contacts.importExcelPanel.getByRole('button', { name: 'Next', exact: true }).click();
      await expect(contacts.importMapperPanel).toBeVisible();
      await expect(contacts.importMapperPanel.getByRole('button', { name: 'Next', exact: true })).toBeVisible();
    });

    test('WA_CONTACT_046 - invalid mobile numbers in Excel are rejected', async () => {
      const file = process.env.FLOWZO_INVALID_CONTACT_FILE;
      test.skip(!file, 'Set FLOWZO_INVALID_CONTACT_FILE to an approved workbook with invalid mobile data.');
      await contacts.openImport();
      await contacts.page.locator('input[type="file"]').setInputFiles(file);
      await contacts.importExcelPanel.getByRole('button', { name: 'Upload', exact: true }).click();
      await contacts.importExcelPanel.getByRole('button', { name: 'Next', exact: true }).click();
      await expect(contacts.page.getByText(/invalid|error|mobile|phone/i).last()).toBeVisible();
    });
  });

  test('WA_CONTACT_047 - Items per Page options are available', async () => {
    const pageSize = contacts.page.getByRole('combobox', { name: 'Items per page:' });
    await pageSize.click();
    const option = contacts.page.getByRole('option', { name: '15', exact: true });
    await expect(option).toBeVisible();
    await option.click();
    await expect(pageSize).toContainText('15');
  });

  test('WA_CONTACT_048 - next page shows the following contacts', async () => {
    const range = contacts.page.getByText(/\d+\s+\u2013\s+\d+\s+of\s+\d+/);
    const before = await range.innerText();
    await contacts.page.getByRole('button', { name: 'Next page' }).click();
    await expect(range).not.toHaveText(before);
  });

  test('WA_CONTACT_049 - previous page returns to the prior contacts', async () => {
    const range = contacts.page.getByText(/\d+\s+\u2013\s+\d+\s+of\s+\d+/);
    const firstPage = await range.innerText();
    await contacts.page.getByRole('button', { name: 'Next page' }).click();
    await contacts.page.getByRole('button', { name: 'Previous page' }).click();
    await expect(range).toHaveText(firstPage);
  });

  test('WA_CONTACT_050 - WhatsApp phone number column can be sorted', async () => {
    const phoneHeader = contacts.page.getByRole('columnheader', { name: 'Whatsapp Phone Number' });
    await phoneHeader.getByRole('button').click();
    await expect(phoneHeader).toHaveAttribute('aria-sort', /ascending|descending/);
  });

  test('WA_CONTACT_051 - Download exports the contact list', async () => {
    const downloadPromise = contacts.page.waitForEvent('download', { timeout: 10_000 });
    await contacts.page.getByRole('button', { name: 'Download', exact: true }).click();
    const exportDialog = contacts.page.getByRole('dialog');
    await exportDialog.getByRole('button', { name: 'OK', exact: true }).click();
    await expect(exportDialog).toHaveCount(0);
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.(csv|xlsx?|xls)$/i);
  });

  test('WA_CONTACT_052 - save a grouped contact without dismissing the group overlay', async () => {
    test.skip(!allowWrites, 'Set FLOWZO_ALLOW_CONTACT_WRITES=1 to create and clean up a test contact.');
    const mobile = uniqueMobileNumber();
    mobilesToClean.push(mobile);
    await contacts.openAddContact();
    await contacts.mobileInput.fill(mobile);
    await contacts.selectOption(contacts.contactGroupSelect, 'test');
    await contacts.saveButton.click({ timeout: 5_000 });
    await expect(contacts.rowForMobile(mobile)).toBeVisible();
  });
});
