import { expect, type Page, test } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8123);
let next = Date.now() % 1_000_000;

/** Signs in a new customer, on the package given. */
async function customer(page: Page, access: object = {}, user: object = {}) {
    const id = next++;
    const account = {
        user: { id, name: 'Karim Rahman', email: `e2e-${id}@example.com`, phone: null, locale: 'bn', admin: false, ...user },
        access: {
            license: 'LIC-1',
            plan: 'pro',
            plan_name: 'Pro',
            trial: true,
            status: 'active',
            active: true,
            ends_at: Math.floor(Date.now() / 1000) + 7 * 86400,
            entitlements: { max_projects: 30, own_brand: true, client_links: true },
            ...access,
        },
    };
    await page.request.post(`http://127.0.0.1:${port + 1}/test/account`, { data: account });
    await page.goto('login');
    await page.locator('input[name="answers[company]"]').fill('রহমান বিল্ডার্স');
    await page.getByRole('button', { name: 'সেভ করে শুরু করুন' }).click();
    await expect(page).toHaveURL(/\/projects$/);
}

async function newHouse(page: Page, name = 'সাভারের বাড়ি') {
    await page.goto('projects/new');
    await page.getByLabel('প্রজেক্টের নাম').fill(name);
    await page.getByRole('button', { name: 'এস্টিমেট তৈরি করুন' }).click();
    await expect(page).toHaveURL(/\/projects\/\d+/);
}

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.beforeEach(({ page }) => {
    page.on('pageerror', (error) => {
        throw error;
    });
    page.on('console', (message) => {
        if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) {
            throw new Error(message.text());
        }
    });
});

test('a visitor gets a house cost without signing in', async ({ page }) => {
    await page.goto('quick');
    const total = page.locator('p[aria-live=polite]').first();
    const before = await total.textContent();
    await page.getByLabel('দৈর্ঘ্য (ফুট)').fill('৫০\'৬"');
    await expect(total).not.toHaveText(before as string);
    expect(await fits(page)).toBe(true);
    await page.getByRole('tab', { name: 'একটি কাজের হিসাব' }).click();
    await expect(page.getByText('সিমেন্ট').first()).toBeVisible();
    await page.getByRole('tab', { name: 'মাপ বদল' }).click();
    await expect(page.getByText('৩,৬০০')).toBeVisible();
});

test('a new customer makes an estimate, changes it and finds it saved', async ({ page }) => {
    await customer(page);
    await expect(page.getByText('প্রথম এস্টিমেট তৈরি করুন')).toBeVisible();
    await newHouse(page);
    const total = page.locator('p[aria-live=polite]').first();
    const before = await total.textContent();
    await page.getByRole('button', { name: /কলাম ঢালাই/ }).click();
    await page.getByLabel('সংখ্যা').first().fill('৫০');
    await expect(total).not.toHaveText(before as string);
    const after = await total.textContent();
    expect(await fits(page)).toBe(true);
    await expect(page.getByRole('status').filter({ hasText: 'সেভ হয়েছে' })).toBeVisible();
    await page.reload();
    await expect(total).toHaveText(after as string);
    for (const tab of ['মালামাল', 'দর', 'মোট ও লাভ', 'কিস্তি', 'আসল খরচ']) {
        await page.getByRole('tab', { name: tab, exact: true }).click();
        expect(await fits(page), tab).toBe(true);
    }
});

test('work is shown by category, and new work goes into the one chosen', async ({ page }) => {
    await customer(page);
    await newHouse(page);
    const categories = page.getByRole('group', { name: 'কাজের ক্যাটাগরি' });
    await categories.getByRole('button', { name: /ইটের গাঁথুনি/ }).click();
    await expect(page.getByRole('button', { name: /৫ ইঞ্চি গাঁথুনি/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /কলাম ঢালাই/ })).toHaveCount(0);
    await categories.getByRole('button', { name: /দরজা, জানালা/ }).click();
    await page.getByRole('button', { name: 'দরজা, জানালা ও গ্রিল: নতুন কাজ' }).click();
    await page.getByRole('button', { name: /নিজের আইটেম/ }).click();
    await expect(page.getByLabel('কোন ভাগে')).toHaveValue('openings');
    expect(await fits(page)).toBe(true);
});

test('the side menu starts small and remembers being opened', async ({ page }, info) => {
    test.skip(info.project.name === 'phone', 'A phone has the menu at the bottom.');
    await customer(page);
    const toggle = page.locator('[aria-controls=side-menu]');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('work done without a connection is not lost', async ({ page, context }) => {
    await customer(page);
    await newHouse(page);
    await context.setOffline(true);
    await page.getByLabel('প্রজেক্টের নাম').fill('নতুন নাম');
    await expect(page.getByText('ইন্টারনেট নেই')).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByRole('status').filter({ hasText: 'সেভ হয়েছে' })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('প্রজেক্টের নাম')).toHaveValue('নতুন নাম');
});

test('the back button does not bring an old copy that cannot be saved', async ({ page }) => {
    await customer(page);
    await newHouse(page);
    await page.getByLabel('প্রজেক্টের নাম').fill('প্রথম বদল');
    await page.getByRole('button', { name: 'কোটেশন PDF' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('প্রথম বদল');
    await page.goBack();
    await expect(page.getByLabel('প্রজেক্টের নাম')).toHaveValue('প্রথম বদল');
    await page.getByLabel('প্রজেক্টের নাম').fill('দ্বিতীয় বদল');
    await expect(page.getByRole('status').filter({ hasText: 'সেভ হয়েছে' })).toBeVisible();
});

test('the quotation hides costs, and a client opens it by link', async ({ page, browser }) => {
    await customer(page);
    await newHouse(page);
    await page.getByRole('button', { name: 'রিপোর্ট ও লিংক' }).click();
    await page.getByRole('button', { name: 'লিংক তৈরি করুন' }).click();
    const link = await page.getByRole('link', { name: 'WhatsApp' }).getAttribute('href');
    const url = decodeURIComponent((link as string).split('text=')[1]);
    const client = await (await browser.newContext()).newPage();
    await client.goto(url);
    await expect(client.getByRole('heading', { level: 1 })).toHaveText('সাভারের বাড়ি');
    await expect(client.getByText('রহমান বিল্ডার্স').first()).toBeVisible();
    expect(await client.content()).not.toMatch(/ওভারহেড|আপনার খরচ|"profit"/);
    await client.close();
});

test('the guide video opens from the first page', async ({ page }) => {
    await customer(page);
    await page.getByRole('button', { name: /ভিডিও গাইড/ }).click();
    const video = page.getByRole('dialog').locator('video');
    await expect(video).toHaveAttribute('src', /\/videos\/estimate-guide\.mp4$/);
    expect(await fits(page)).toBe(true);
    await page.getByRole('button', { name: 'বন্ধ করুন' }).click();
    await expect(video).toHaveCount(0);
});

test('Excel files come down', async ({ page }) => {
    await customer(page);
    await newHouse(page);
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Excel', exact: true }).click()]);
    expect(file.suggestedFilename()).toBe('সাভারের বাড়ি BOQ.xlsx');
});

test('an ended package shows everything and changes nothing', async ({ page }) => {
    await customer(page);
    await newHouse(page);
    const address = page.url();
    const id = next - 1;
    await page.request.post(`http://127.0.0.1:${port + 1}/test/account`, {
        data: {
            user: { id, name: 'Karim', email: `e2e-${id}@example.com`, phone: null, locale: 'bn', admin: false },
            access: { status: 'expired', plan_name: 'Pro', entitlements: {} },
        },
    });
    await page.goto('login?as=0');
    await page.goto(address);
    await expect(page.getByText('আপনার প্যাকেজের মেয়াদ শেষ।')).toBeVisible();
    await expect(page.getByLabel('প্রজেক্টের নাম')).toBeDisabled();
    await expect(page.getByRole('button', { name: 'কাজ যোগ করুন' })).toHaveCount(0);
});

test('prices, settings and publishing', async ({ page }, info) => {
    await customer(page, {}, { admin: true });
    await page.goto('rates');
    await page.getByLabel(/^সিমেন্ট/).fill('৬০০');
    await page.getByRole('button', { name: 'সেভ করুন' }).click();
    await expect(page.getByText('সেভ হয়েছে।')).toBeVisible();
    await page.goto('settings');
    await page.getByLabel('শর্ত').fill('পানি ও বিদ্যুৎ ক্লায়েন্ট দেবেন।');
    await page.getByRole('button', { name: 'সেভ করুন' }).click();
    await expect(page.getByText('সেভ হয়েছে।')).toBeVisible();
    await page.goto('admin/rates');
    // Phone and desktop share one database, and typing the price that is there already changes nothing.
    await page
        .getByLabel('দর', { exact: true })
        .nth(1)
        .fill(info.project.name === 'phone' ? '৯২' : '৯৩');
    await page.getByRole('button', { name: '১টি দর প্রকাশ করুন' }).click();
    await expect(page.getByText('নতুন বাজারদর প্রকাশ হয়েছে।')).toBeVisible();
    expect(await fits(page)).toBe(true);
});

test('everything reads in English too', async ({ page }) => {
    await page.goto('quick');
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Construction cost calculator');
    expect(await page.locator('main').innerText()).not.toMatch(/[\u0980-\u09f1]/);
    expect(await fits(page)).toBe(true);
});
