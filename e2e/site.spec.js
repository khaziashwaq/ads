import { expect, test } from '@playwright/test';

const csv = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const ADS = csv('search.csv', 'Search terms report\n"November 1, 2026 - November 30, 2026"\nSearch term,Clicks,Currency code,Cost,Conversions\nplumber near me,40,USD,400.00,8.00\nplumber salary,10,USD,90.00,0.00\n');
const changes = day => csv('changes.csv', `Change history report\n"November 1, 2026 - November 30, 2026"\nDate & time,User,Campaign,Ad group,Changes\n"Nov ${day}, 2026, 9:00:00 AM",jo@agency.example,Main,,"1 budget changed\n1 ad created"\n"Nov 2, 2026, 9:00:00 AM",owner@shop.example,Main,,1 keyword added\n`);

test.beforeEach(async ({ page }) => {
  page.on('pageerror', e => { throw e; });
  page.on('console', m => { if (/Content Security Policy|hydrat/i.test(m.text())) throw Error(m.text()); });
});

test('the example works on first visit', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '$775 looks wasted' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Month by month' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a search report stays in the browser', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Month by month' })).toBeVisible();
  const sent = []; page.on('request', r => { if (r.method() === 'POST') sent.push(r.url()); });
  await page.getByLabel('Open a search report').last().setInputFiles(ADS);
  await expect(page.getByRole('heading', { name: '$90 looks wasted' })).toBeVisible();
  await expect(page.getByLabel('Block list', { exact: true })).toHaveValue('[plumber salary]');
  expect(sent).toEqual([]);
});

test('a wrong file gets a plain explanation', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Open a search report').last().setInputFiles(csv('x.csv', 'a,b\n1,2'));
  await expect(page.getByRole('alert').filter({ hasText: 'could not find a “Search term” column' })).toBeVisible();
});

test('buy a report, come back, and open it again later', async ({ page, context }) => {
  await page.goto('/');
  await page.getByLabel('Open a search report').last().setInputFiles(ADS);
  await page.getByLabel('Open a change log').last().setInputFiles(changes(5));
  await page.getByLabel('owner@shop.example').uncheck();
  await expect(page.getByRole('heading', { name: 'The agency made changes on 1 of 30 days' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Month by month' })).toBeHidden(); // not before paying

  const sent = []; page.on('request', r => { if (r.method() === 'POST') sent.push(r.postData()); });
  await page.route('**/api/report', async r => { await new Promise(f => setTimeout(f, 800)); await r.continue(); });
  await page.getByRole('button', { name: 'Get the report for $19' }).click();
  await page.waitForURL(/payment_id=pay_test/);
  await expect(page.getByRole('heading', { name: 'The agency made changes on 1 of 30 days' })).toBeVisible();
  expect(await page.getByText('Longest quiet spell').count()).toBe(0); // the example report must not pose as theirs while it loads
  await expect(page.getByRole('heading', { name: 'Month by month' })).toBeVisible();
  await expect(page.getByText('We paid $90 for searches like “plumber salary”')).toBeVisible();
  await expect(page.getByLabel('owner@shop.example')).not.toBeChecked();
  expect(page.url()).not.toContain('email');
  expect(sent.join()).not.toMatch(/agency\.example|shop\.example|Main/);
  const id = new URL(page.url()).searchParams.get('payment_id');

  // Another day: a new tab with nothing saved, typing the number from the receipt.
  const later = await context.newPage(); await later.goto('/');
  await later.getByLabel('Open a change log').last().setInputFiles(changes(5));
  await later.getByText('Already paid for this log?').click();
  await later.getByLabel('Payment number').fill(id);
  await later.getByRole('button', { name: 'Open my report' }).click();
  await expect(later.getByRole('heading', { name: 'Month by month' })).toBeVisible();

  // The same payment does not open a different log.
  await later.getByLabel('Open a change log').last().setInputFiles(changes(6));
  await expect(later.getByRole('alert').filter({ hasText: 'different change log' })).toBeVisible();
  await expect(later.getByRole('heading', { name: 'Month by month' })).toBeHidden();
});

test('a made-up payment number opens nothing', async ({ page }) => {
  await page.goto('/?payment_id=pay_madeup123');
  await page.getByLabel('Open a change log').last().setInputFiles(changes(5));
  await expect(page.getByRole('alert').filter({ hasText: 'wasn’t found' })).toBeVisible();
  await page.goto('/?payment_id=demo');
  await page.getByLabel('Open a change log').last().setInputFiles(changes(5));
  await expect(page.getByRole('alert').filter({ hasText: 'isn’t paid for yet' })).toBeVisible();
});

test('dropping a change log on the page opens it', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '$775 looks wasted' })).toBeVisible(); // the page is ready
  await page.evaluate(text => {
    const d = new DataTransfer(); d.items.add(new File([text], 'changes.csv'));
    document.querySelector('#files').dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true }));
  }, changes(5).buffer.toString());
  await expect(page.getByRole('heading', { name: 'The agency made changes on 2 of 30 days' })).toBeVisible();
});

test('other pages, previews and headers', async ({ page, request }) => {
  for (const p of ['/privacy', '/terms']) { await page.goto(p); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); }
  expect((await page.goto('/nope')).status()).toBe(404);
  for (const p of ['/robots.txt', '/sitemap.xml', '/opengraph-image', '/icon.svg']) expect((await request.get(p)).ok(), p).toBe(true);
  expect((await request.get('/')).headers()['content-security-policy']).toContain("connect-src 'self'");
});
