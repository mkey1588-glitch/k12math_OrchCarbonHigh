import { test, expect, Page, Locator } from '@playwright/test';

async function getHudXp(page: Page): Promise<number> {
  const xpText = await page.locator('header').getByText(/\d+ XP$/).innerText();
  const match = xpText.match(/(\d+)\s*XP/);
  if (!match) {
    throw new Error(`Could not parse HUD XP from: "${xpText}"`);
  }
  return Number(match[1]);
}

async function getHudMode(page: Page): Promise<'Free Explore' | 'Campaign Lock'> {
  const modeBtn = page.locator('button[aria-label^="Mode:"]');
  const text = (await modeBtn.innerText()).trim();
  if (text.includes('Free Explore')) return 'Free Explore';
  if (text.includes('Campaign Lock')) return 'Campaign Lock';
  throw new Error(`Unexpected HUD mode button text: "${text}"`);
}

async function setRangeValue(locator: Locator, value: number) {
  await locator.evaluate((el, val) => {
    const input = el as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(val));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function tabUntilFocused(page: Page, target: Locator, maxTabs = 65) {
  for (let i = 0; i < maxTabs; i++) {
    const isFocused = await target.evaluate((el) => document.activeElement === el);
    if (isFocused) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

const INITIAL_LAB_BUTTON_RE = /^Record Lab Exploration \(\+15 XP\)$/i;
const RECORDED_LAB_BUTTON_RE = /^Lab Exploration Recorded \(\+15 XP\)$/i;
const ANY_LAB_ACTION_BUTTON_RE =
  /^(?:Record Lab Exploration|Lab Exploration Recorded) \(\+15 XP\)$/i;

function getInitialLabButton(page: Page): Locator {
  return page.locator('#arena-panel-lab2d').getByRole('button', { name: INITIAL_LAB_BUTTON_RE });
}

function getRecordedLabButton(page: Page): Locator {
  return page.locator('#arena-panel-lab2d').getByRole('button', { name: RECORDED_LAB_BUTTON_RE });
}

function getLabActionButton(page: Page): Locator {
  return page
    .locator('#arena-panel-lab2d')
    .getByRole('button', { name: ANY_LAB_ACTION_BUTTON_RE });
}

async function confirmBothInitialLabControlsReady(pageA: Page, pageB: Page): Promise<void> {
  await Promise.all([
    expect(getInitialLabButton(pageA)).toBeVisible({ timeout: 10_000 }),
    expect(getInitialLabButton(pageB)).toBeVisible({ timeout: 10_000 }),
    expect(getInitialLabButton(pageA)).toBeEnabled({ timeout: 10_000 }),
    expect(getInitialLabButton(pageB)).toBeEnabled({ timeout: 10_000 }),
  ]);
  expect(await getHudXp(pageA)).toBe(0);
  expect(await getHudXp(pageB)).toBe(0);
}

async function expectLabTerminalState(
  page: Page,
  expectedXp: number,
  timeout = 5_000
): Promise<void> {
  await expect(async () => {
    await expect(getRecordedLabButton(page)).toBeVisible({ timeout: 1_000 });
    expect(await getHudXp(page)).toBe(expectedXp);
  }).toPass({ timeout });
}

test.describe('NUMINA Cross-Tab Persistence, Campaign Sync, Keyboard Navigation & Fraction Transfer', () => {
  test('P0: two different lab awards reconcile to 30 XP in both write orders (A->B and B->A)', async ({
    browser,
  }) => {
    for (const firstWriter of ['A', 'B'] as const) {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      expect(await getHudMode(pageA)).toBe('Free Explore');
      expect(await getHudMode(pageB)).toBe('Free Explore');
      expect(await getHudXp(pageA)).toBe(0);
      expect(await getHudXp(pageB)).toBe(0);

      if (firstWriter === 'A') {
        await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
        await expect.poll(() => getHudXp(pageA)).toBe(15);

        await pageB.getByRole('button', { name: /Record Lab Exploration/i }).click();
        await expect.poll(() => getHudXp(pageB)).toBe(30);
      } else {
        await pageB.getByRole('button', { name: /Record Lab Exploration/i }).click();
        await expect.poll(() => getHudXp(pageB)).toBe(15);

        await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
        await expect.poll(() => getHudXp(pageA)).toBe(30);
      }

      await pageA.reload();
      await pageB.reload();

      expect(await getHudXp(pageA)).toBe(30);
      expect(await getHudXp(pageB)).toBe(30);
      await expect(pageA.getByRole('button', { name: /Lab Exploration Recorded/i })).toBeVisible();
      await expect(pageB.getByRole('button', { name: /Lab Exploration Recorded/i })).toBeVisible();

      await context.close();
    }
  });

  test('P1: simultaneous durable writes, immediate tab shutdown, cold reload & StorageEvent fallback without BroadcastChannel', async ({
    browser,
  }) => {
    // 1. Simultaneous distinct lab awards across two tabs (first action from either tab) -> close both -> cold third tab preserves 30 XP
    for (const firstTab of ['A', 'B'] as const) {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      await confirmBothInitialLabControlsReady(pageA, pageB);

      const [firstPage, secondPage] = firstTab === 'A' ? [pageA, pageB] : [pageB, pageA];
      await Promise.all([
        getInitialLabButton(firstPage).click({ timeout: 5_000 }),
        getInitialLabButton(secondPage).click({ timeout: 5_000 }),
      ]);
      await Promise.all([
        expect(getRecordedLabButton(firstPage)).toBeVisible({ timeout: 5_000 }),
        expect(getRecordedLabButton(secondPage)).toBeVisible({ timeout: 5_000 }),
      ]);
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      await expectLabTerminalState(pageC, 30);

      await pageC.goto('/?topic=g35-fractions-decimals&step=lab2d');
      await expectLabTerminalState(pageC, 30);
      await context.close();
    }

    // 2. Simultaneous same-lab award across two tabs (first action from either tab) -> allow synchronized terminal state -> close both -> cold third tab preserves 15 XP
    for (const firstTab of ['A', 'B'] as const) {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=k2-counting-place-value&step=lab2d');

      await confirmBothInitialLabControlsReady(pageA, pageB);

      const [firstPage, secondPage] = firstTab === 'A' ? [pageA, pageB] : [pageB, pageA];
      await Promise.all([
        getLabActionButton(firstPage).click({ timeout: 5_000 }),
        getLabActionButton(secondPage).click({ timeout: 5_000 }),
      ]);
      await Promise.all([
        expectLabTerminalState(firstPage, 15),
        expectLabTerminalState(secondPage, 15),
      ]);
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      await expectLabTerminalState(pageC, 15);
      await context.close();
    }

    // 3. Intentional reset while another tab is stale -> close both -> cold reload stays 0 XP
    {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      await confirmBothInitialLabControlsReady(pageA, pageB);

      await getInitialLabButton(pageA).click({ timeout: 5_000 });
      await expectLabTerminalState(pageA, 15);
      await expect.poll(() => getHudXp(pageB), { timeout: 5_000 }).toBe(15);

      await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
      await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();
      await expect(async () => {
        await expect(getInitialLabButton(pageA)).toBeVisible({ timeout: 1_000 });
        expect(await getHudXp(pageA)).toBe(0);
      }).toPass({ timeout: 5_000 });

      // Stale tab B closes right alongside A
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      await expect(async () => {
        await expect(getInitialLabButton(pageC)).toBeVisible({ timeout: 1_000 });
        expect(await getHudXp(pageC)).toBe(0);
      }).toPass({ timeout: 5_000 });
      await context.close();
    }

    // 4. StorageEvent-only delivery when BroadcastChannel is unavailable
    {
      const context = await browser.newContext();
      await context.addInitScript(() => {
        Object.defineProperty(window, 'BroadcastChannel', {
          value: undefined,
          configurable: true,
        });
      });

      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      await confirmBothInitialLabControlsReady(pageA, pageB);

      // Lab award propagates via StorageEvent
      await getInitialLabButton(pageA).click({ timeout: 5_000 });
      await expectLabTerminalState(pageA, 15);
      await expect.poll(() => getHudXp(pageB), { timeout: 5_000 }).toBe(15);

      // Second lab award propagates back via StorageEvent
      await getInitialLabButton(pageB).click({ timeout: 5_000 });
      await expectLabTerminalState(pageB, 30);
      await expect.poll(() => getHudXp(pageA), { timeout: 5_000 }).toBe(30);

      // Campaign switch propagates via StorageEvent and closes locked Fractions in B
      await pageA.locator('button[aria-label^="Mode:"]').click();
      await expect.poll(() => getHudMode(pageB), { timeout: 5_000 }).toBe('Campaign Lock');
      await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveCount(0);

      // Intentional reset propagates via StorageEvent to B
      await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
      await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();
      await expect.poll(() => getHudXp(pageB), { timeout: 5_000 }).toBe(0);
      expect(await getHudMode(pageB)).toBe('Campaign Lock');

      await context.close();
    }
  });

  test('P0: duplicate one-time lab award across two tabs totals 15 XP across repeats and reloads', async ({
    browser,
  }) => {
    for (const firstWriter of ['A', 'B'] as const) {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=k2-counting-place-value&step=lab2d');

      await confirmBothInitialLabControlsReady(pageA, pageB);

      const [firstPage, secondPage] = firstWriter === 'A' ? [pageA, pageB] : [pageB, pageA];
      await getInitialLabButton(firstPage).click({ timeout: 5_000 });
      await expectLabTerminalState(firstPage, 15);

      await getLabActionButton(secondPage).click({ timeout: 5_000 });
      await getLabActionButton(firstPage).click({ timeout: 5_000 });
      await getLabActionButton(secondPage).click({ timeout: 5_000 });

      await Promise.all([
        expectLabTerminalState(pageA, 15),
        expectLabTerminalState(pageB, 15),
      ]);

      await pageA.reload();
      await pageB.reload();
      await Promise.all([
        expectLabTerminalState(pageA, 15),
        expectLabTerminalState(pageB, 15),
      ]);

      await Promise.all([pageA.close(), pageB.close()]);
      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      await expectLabTerminalState(pageC, 15);

      await context.close();
    }
  });

  test('P0: stale tab actions preserve progress and cannot resurrect records after intentional reset', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

    await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
    await pageB.getByRole('button', { name: /Record Lab Exploration/i }).click();
    await expect.poll(() => getHudXp(pageA)).toBe(30);
    await expect.poll(() => getHudXp(pageB)).toBe(30);

    await pageA.locator('button[aria-label^="Mode:"]').click();
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    await pageB.getByRole('button', { name: 'K–12 Atlas' }).click();
    await pageB.getByRole('button', { name: 'Launch Arena' }).first().click();
    await pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i }).click();

    await pageA.reload();
    expect(await getHudXp(pageA)).toBe(30);
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
    await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();

    await expect.poll(() => getHudXp(pageA)).toBe(0);
    await expect.poll(() => getHudXp(pageB)).toBe(0);
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    await pageB.getByRole('tab', { name: /1\. Learn & Scenarios/i }).click();
    await pageB.getByRole('button', { name: 'K–12 Atlas' }).click();
    await pageA.reload();
    await pageB.reload();

    expect(await getHudXp(pageA)).toBe(0);
    expect(await getHudXp(pageB)).toBe(0);
    expect(await getHudMode(pageA)).toBe('Campaign Lock');
    expect(await getHudMode(pageB)).toBe('Campaign Lock');

    await context.close();
  });

  test('P0: concurrent quest stages across two tabs reconcile awards and Campaign unlock', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await pageA.goto('/?topic=k2-counting-place-value&step=challenge');
    await pageB.goto('/?topic=k2-counting-place-value&step=challenge');

    await setRangeValue(pageA.getByRole('slider', { name: '10-Boxes' }), 4);
    await setRangeValue(pageA.getByRole('slider', { name: 'Loose Ones' }), 7);
    await pageA.getByRole('button', { name: /Lock In & Test Calibration/i }).click();
    await expect(pageA.getByRole('status').filter({ hasText: 'Target Locked!' })).toBeVisible();

    await pageA.getByRole('button', { name: 'Mission 2' }).click();
    await setRangeValue(pageA.getByRole('slider', { name: '10-Boxes' }), 6);
    await setRangeValue(pageA.getByRole('slider', { name: 'Loose Ones' }), 2);
    await pageA.getByRole('button', { name: /Lock In & Test Calibration/i }).click();
    await expect(pageA.getByRole('status').filter({ hasText: 'Target Locked!' })).toBeVisible();
    await expect.poll(() => getHudXp(pageA)).toBe(30);

    await pageB.getByRole('button', { name: 'Mission 3' }).click();
    await setRangeValue(pageB.getByRole('slider', { name: '100-Crates' }), 2);
    await setRangeValue(pageB.getByRole('slider', { name: '10-Boxes' }), 3);
    await setRangeValue(pageB.getByRole('slider', { name: 'Loose Ones' }), 5);
    await pageB.getByRole('button', { name: /Lock In & Test Calibration/i }).click();

    await expect.poll(() => getHudXp(pageA)).toBe(95);
    await expect.poll(() => getHudXp(pageB)).toBe(95);

    await pageA.locator('button[aria-label^="Mode:"]').click();
    await pageA.goto('/?topic=k2-addition-subtraction&step=lab2d');
    expect(await getHudMode(pageA)).toBe('Campaign Lock');
    await expect(pageA.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await context.close();
  });

  test('P0/P1: cross-tab Campaign lock closes B, preserves Campaign after B nav/reload, ignores mode param, and copies clean share link', async ({
    browser,
    baseURL,
  }) => {
    const expectedOrigin = new URL(baseURL!).origin;
    const context = await browser.newContext({
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await pageA.goto('/');
    const enterCosmosBtn = pageA.getByRole('button', { name: /Enter 3D Cosmos/i });
    if (await enterCosmosBtn.isVisible()) {
      await enterCosmosBtn.click();
    }
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

    expect(await getHudMode(pageA)).toBe('Free Explore');
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    // Explicitly switch A to Campaign Lock -> B must close locked Fractions lab immediately
    await pageA.locator('button[aria-label^="Mode:"]').click();
    await expect.poll(() => getHudMode(pageB)).toBe('Campaign Lock');
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveCount(0);
    await expect(pageB.getByRole('alert')).toContainText('Fractions, Equivalence & Decimals');

    // Page B navigates using prerequisite CTA and selects Learn & Scenarios -> reload preserves Campaign
    await pageB
      .getByRole('button', {
        name: /Start Next Prerequisite: Counting, Subitizing & Base-10 Place Value/i,
      })
      .first()
      .click();
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await pageB.getByRole('tab', { name: /1\. Learn & Scenarios/i }).click();
    await expect(pageB.getByRole('tab', { name: /1\. Learn & Scenarios/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await pageB.reload();
    expect(await getHudMode(pageB)).toBe('Campaign Lock');

    // Legacy ?mode=free stays inert in Campaign Lock
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d&mode=free');
    expect(await getHudMode(pageB)).toBe('Campaign Lock');
    expect(pageB.url()).not.toContain('mode=');
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveCount(0);

    // Switch back to Free Explore in A -> B restores access; Share Link uses configured origin with only topic and step
    await pageA.locator('button[aria-label^="Mode:"]').click();
    await expect.poll(() => getHudMode(pageB)).toBe('Free Explore');
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d&mode=campaign');
    expect(await getHudMode(pageB)).toBe('Free Explore');
    expect(pageB.url()).toBe(`${expectedOrigin}/?topic=g35-fractions-decimals&step=lab2d`);
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await pageB.getByRole('button', { name: /Copy share link for Fractions/i }).click();
    const copied = await pageB.evaluate(() => navigator.clipboard.readText());
    const parsedUrl = new URL(copied);
    expect(copied).toBe(`${expectedOrigin}/?topic=g35-fractions-decimals&step=lab2d`);
    expect(parsedUrl.origin).toBe(expectedOrigin);
    expect(parsedUrl.searchParams.get('topic')).toBe('g35-fractions-decimals');
    expect(parsedUrl.searchParams.get('step')).toBe('lab2d');
    expect(Array.from(parsedUrl.searchParams.keys())).toEqual(['topic', 'step']);

    await context.close();
  });

  test('P1: dimension tablist keyboard navigation (ArrowRight, ArrowLeft, Home, End) and tabpanel ARIA wiring', async ({
    page,
  }) => {
    await page.goto('/?topic=k2-counting-place-value&step=lab2d');

    const tabLearn = page.getByRole('tab', { name: /1\. Learn & Scenarios/i });
    const tabLab2d = page.getByRole('tab', { name: /2\. 2D Animation Lab/i });
    const tabStudio3d = page.getByRole('tab', { name: /3\. 3D Spatial Studio/i });
    const tabChallenge = page.getByRole('tab', { name: /4\. Game Arena/i });

    for (const [tab, idSuffix] of [
      [tabLearn, 'learn'],
      [tabLab2d, 'lab2d'],
      [tabStudio3d, 'studio3d'],
      [tabChallenge, 'challenge'],
    ] as const) {
      await expect(tab).toHaveAttribute('aria-controls', `arena-panel-${idSuffix}`);
      await expect(page.locator(`#arena-panel-${idSuffix}`)).toHaveAttribute('role', 'tabpanel');
      await expect(page.locator(`#arena-panel-${idSuffix}`)).toHaveAttribute(
        'aria-labelledby',
        `arena-tab-${idSuffix}`
      );
    }

    await tabLab2d.focus();
    await expect(tabLab2d).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tabStudio3d).toBeFocused();
    await expect(tabStudio3d).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-studio3d')).toBeVisible();
    await expect.poll(() => page.url()).toContain('step=studio3d');

    await page.keyboard.press('End');
    await expect(tabChallenge).toBeFocused();
    await expect(tabChallenge).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-challenge')).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(tabLearn).toBeFocused();
    await expect(tabLearn).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-learn')).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await expect(tabChallenge).toBeFocused();
    await expect(tabChallenge).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('Home');
    await expect(tabLearn).toBeFocused();
    await expect(tabLearn).toHaveAttribute('aria-selected', 'true');
  });

  test('P1: fraction assisted practice, unaided transfer & reload by keyboard only at 390x844', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?topic=g35-fractions-decimals&step=lab2d');

    const panel = page.locator('#arena-panel-lab2d');
    await expect(panel.getByText('Stage 1: Explore the Visual Fraction')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Stage 1: interact with Fraction A denominator slider strictly via keyboard
    const fracADenSlider = panel.getByRole('slider', { name: 'Fraction A Denominator' });
    await tabUntilFocused(page, fracADenSlider);
    await page.keyboard.press('ArrowRight');

    // Stage 3 stepper is locked until guided comparison is corrected
    const stage3Btn = panel.getByRole('button', { name: /3\. Unaided Transfer/i });
    await expect(stage3Btn).toHaveAttribute('aria-disabled', 'true');

    // Advance by keyboard to Stage 2: Guided Comparison
    const toGuidedBtn = panel.getByRole('button', { name: 'Continue to Guided Comparison' });
    await page.locator('#arena-panel-lab2d').getByRole('button', { name: '1. Explore Fraction Lab' }).focus();
    await tabUntilFocused(page, toGuidedBtn);
    await page.keyboard.press('Enter');

    await expect(panel.getByRole('heading', { name: 'Stage 2: Guided Unit-Fraction Comparison' })).toBeVisible();
    // Interactive lab calculator readout is unmounted; no answer-bearing readout in DOM/ARIA
    await expect(panel.getByText(/Common Subdivisions:/i)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Submit wrong unit-fraction comparison (1/6 > 1/4) strictly via keyboard
    const guidedRadioGroup = panel.locator('input[name="guided-unit-fraction"]');
    await tabUntilFocused(page, guidedRadioGroup.first());
    await page.keyboard.press('ArrowDown');
    await expect(guidedRadioGroup.nth(1)).toBeChecked();

    const checkGuidedBtn = panel.getByRole('button', { name: 'Check Comparison' });
    await tabUntilFocused(page, checkGuidedBtn);
    await page.keyboard.press('Enter');

    await expect(panel.getByRole('alert')).toContainText('1/4 m > 1/6 m');
    await expect(panel).toContainText('Assisted Practice: 1');
    await expect(panel).toContainText('Unaided Transfer: Not yet earned');

    // Correct guided comparison to 1/4 > 1/6 strictly via keyboard
    await guidedRadioGroup.nth(1).focus();
    await page.keyboard.press('ArrowUp');
    await expect(guidedRadioGroup.first()).toBeChecked();
    await tabUntilFocused(page, checkGuidedBtn);
    await page.keyboard.press('Enter');

    await expect(panel).toContainText('Corrected! 1/4 m > 1/6 m');
    const toTransferBtn = panel.getByRole('button', { name: 'Continue to Unaided Transfer' });
    await tabUntilFocused(page, toTransferBtn);
    await page.keyboard.press('Enter');

    // Stage 3 Item 0: different denominators (1/8 vs 1/5) & different context (Mountain Trail Canteens)
    await expect(panel.getByRole('heading', { name: 'Stage 3: Unaided Fraction Transfer' })).toBeVisible();
    await expect(panel).toContainText('Mountain Trail Canteens');
    await expect(panel).toContainText('1/8 L');
    await expect(panel).toContainText('1/5 L');
    // No answer or hint exposed initially in visible UI or ARIA tree
    expect(await panel.innerText()).not.toContain('smaller denominator means fewer splits');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Try wrong answer on Item 0 via keyboard -> records Assisted Practice: 2, keeps Transfer Not yet earned
    const item0Radios = panel.locator('input[type="radio"]');
    await tabUntilFocused(page, item0Radios.first());
    await page.keyboard.press('Space');
    await expect(item0Radios.first()).toBeChecked();
    const submitTransferBtn = panel.getByRole('button', { name: 'Submit Transfer Answer' });
    await tabUntilFocused(page, submitTransferBtn);
    await page.keyboard.press('Enter');

    await expect(panel.getByRole('alert')).toContainText('Assisted Practice Recorded');
    await expect(panel).toContainText('Assisted Practice: 2');
    await expect(panel).toContainText('Unaided Transfer: Not yet earned');
    expect(await getHudXp(page)).toBe(0);

    // Load Fresh Transfer Problem strictly via keyboard
    const freshProblemBtn = panel.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    await tabUntilFocused(page, freshProblemBtn);
    await page.keyboard.press('Enter');

    // Item 1: Greenhouse Roof Frames (1/3 vs 1/7) with no answer or hint initially
    await expect(panel).toContainText('Greenhouse Roof Frames');
    await expect(panel).toContainText('1/3');
    await expect(panel).toContainText('1/7');
    expect(await panel.innerText()).not.toContain('Dividing into 3 equal shares');

    // Answer correctly on unhinted first attempt strictly via keyboard -> earns Transfer Verified (1/1)
    const item1Radios = panel.locator('input[type="radio"]');
    await tabUntilFocused(page, item1Radios.first());
    await page.keyboard.press('Space');
    await expect(item1Radios.first()).toBeChecked();
    await tabUntilFocused(page, submitTransferBtn);
    await page.keyboard.press('Enter');

    await expect(panel.getByRole('status').filter({ hasText: 'Unaided Transfer Evidence Earned!' })).toBeVisible();
    await expect(panel).toContainText('Unaided Transfer: Verified (1/1)');
    // Preserves existing XP/star reward semantics
    expect(await getHudXp(page)).toBe(0);

    // Reload and verify durable persistence of assisted practice & unaided transfer verification
    await page.reload();
    await expect(panel.getByRole('heading', { name: 'Stage 3: Unaided Fraction Transfer' })).toBeVisible();
    await expect(panel).toContainText('Assisted Practice: 2');
    await expect(panel).toContainText('Unaided Transfer: Verified (1/1)');
  });

  test('P0 math recheck: 50.0% & 38.8% errors, 280° & 360° 3D volumes, 2D 4.65 integral, and unspoiled Fraction Mission 1', async ({
    page,
  }) => {
    await page.goto('/?topic=g35-fractions-decimals&step=challenge');

    const missionPanel = page.locator('#arena-panel-challenge');
    const initialText = await missionPanel.innerText();
    expect(initialText).toContain('2/3');
    expect(initialText).toContain('1/6');
    expect(initialText).not.toMatch(/4\/6|\b4\s*scoops\b|\bfour\b/i);
    const gaugeAria = await missionPanel
      .locator('[role="status"][aria-label*="Live Simulation Gauge"]')
      .getAttribute('aria-label');
    expect(gaugeAria ?? '').not.toMatch(/4\/6|\b4\s*scoops\b|\bfour\b/i);

    await missionPanel.getByRole('button', { name: /Conceptual Hint/i }).click();
    await expect(missionPanel).toContainText('4/6');
    await setRangeValue(missionPanel.getByRole('slider', { name: '1/6-Cup Scoops' }), 4);
    await missionPanel.getByRole('button', { name: /Lock In & Test Calibration/i }).click();
    await expect(missionPanel).toContainText('Target Locked!');

    await missionPanel.getByRole('button', { name: 'Mission 2' }).click();
    await expect(missionPanel).toContainText('50.0% relative error');

    await missionPanel.getByRole('button', { name: 'Mission 3' }).click();
    await expect(missionPanel).toContainText('38.8% relative error');

    await page.goto('/?topic=g912-integrals-ftc&step=studio3d');
    const studioPanel = page.locator('#arena-panel-studio3d');
    await expect(studioPanel).toContainText('(280/360)·π∫₀³ f(x)² dx = 24.08');
    const sweepSlider = studioPanel.getByRole('slider', { name: '3D Sweep (°)' });
    await expect(sweepSlider).toHaveAttribute('aria-valuenow', '280');
    await expect(sweepSlider).toHaveAttribute('aria-valuetext', '280°');

    await setRangeValue(sweepSlider, 360);
    await expect(sweepSlider).toHaveAttribute('aria-valuenow', '360');
    await expect(studioPanel).toContainText('30.96');

    await page.getByRole('tab', { name: /2\. 2D Animation Lab/i }).click();
    await expect(page.locator('#arena-panel-lab2d')).toContainText('4.65');
  });

  test('P0/P1: 4th-item boundary set exhaustion, practice-vs-evidence after reload & 2nd tab, and Set 2 transfer at 390x844 by keyboard', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.goto('/?topic=g35-fractions-decimals&step=lab2d');

    const panelA = pageA.locator('#arena-panel-lab2d');
    await expect(pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).resolves.toBe(true);

    // Stage 1 -> Stage 2 -> solve Guided Comparison (1/4 m > 1/6 m) -> Stage 3 via keyboard
    const toGuidedBtn = panelA.getByRole('button', { name: 'Continue to Guided Comparison' });
    await panelA.getByRole('button', { name: '1. Explore Fraction Lab' }).focus();
    await tabUntilFocused(pageA, toGuidedBtn);
    await pageA.keyboard.press('Enter');

    const guidedRadio = panelA.locator('input[name="guided-unit-fraction"]').first();
    await tabUntilFocused(pageA, guidedRadio);
    await pageA.keyboard.press('Space');
    const checkGuidedBtn = panelA.getByRole('button', { name: 'Check Comparison' });
    await tabUntilFocused(pageA, checkGuidedBtn);
    await pageA.keyboard.press('Enter');
    await expect(panelA).toContainText('Corrected! 1/4 m > 1/6 m');

    const toTransferBtn = panelA.getByRole('button', { name: 'Continue to Unaided Transfer' });
    await tabUntilFocused(pageA, toTransferBtn);
    await pageA.keyboard.press('Enter');

    // Walk all 4 Set 1 items via keyboard: Optional Hint -> Load Fresh Transfer Problem
    const expectedBadges = [
      'Mountain Trail Canteens',
      'Greenhouse Roof Frames',
      'Cedar Herb Planters',
      'Pottery Studio Clay Blocks',
    ];
    for (let i = 0; i < expectedBadges.length; i++) {
      await expect(panelA).toContainText(expectedBadges[i]);
      expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

      const hintBtn = panelA.getByRole('button', { name: /Optional Hint/i });
      await tabUntilFocused(pageA, hintBtn);
      await pageA.keyboard.press('Enter');
      await expect(panelA.getByRole('note')).toContainText('Hint (Assisted Practice)');

      const nextBtn = panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' });
      await tabUntilFocused(pageA, nextBtn);
      await pageA.keyboard.press('Enter');
    }

    // After 4th item, Pottery Studio question & hint disappear cleanly; Set 1 Complete appears
    await expect(panelA.getByRole('heading', { name: /Stage 3: Set 1 Complete/i })).toBeVisible();
    await expect(panelA).not.toContainText('Pottery Studio Clay Blocks are sliced');
    await expect(panelA).not.toContainText('Hint (Assisted Practice):');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Reopen a used/hinted item (Mountain Trail Canteens) via keyboard & verify persistent hint + practice-only eligibility
    const practiceTrailBtn = panelA.getByRole('button', { name: /Practice: Mountain Trail Canteens/i });
    await tabUntilFocused(pageA, practiceTrailBtn);
    await pageA.keyboard.press('Enter');

    await expect(panelA.getByRole('heading', { name: /Stage 3: Practice Review/i })).toBeVisible();
    await expect(panelA).toContainText('Mountain Trail Canteens');
    await expect(panelA.getByRole('note')).toContainText('Hint (Assisted Practice)');

    // Reload A and open a second tab B -> both still show recorded hint & practice-only status
    await pageA.reload();
    await expect(panelA).toContainText('Mountain Trail Canteens');
    await expect(panelA.getByRole('note')).toContainText('Hint (Assisted Practice)');

    const pageB = await context.newPage();
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelB = pageB.locator('#arena-panel-lab2d');
    await expect(panelB).toContainText('Mountain Trail Canteens');
    await expect(panelB.getByRole('note')).toContainText('Hint (Assisted Practice)');

    // Submitting right answer (1/5 L) on reopened hinted item counts as Assisted Practice, NOT Unaided Transfer
    const trailRadios = panelA.locator('input[type="radio"]');
    await panelA.getByRole('heading', { name: /Stage 3: Practice Review/i }).focus();
    await tabUntilFocused(pageA, trailRadios.first());
    await pageA.keyboard.press('ArrowDown');
    await expect(trailRadios.nth(1)).toBeChecked();
    const submitBtnA = panelA.getByRole('button', { name: 'Submit Transfer Answer' });
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA).toContainText('Assisted Practice Recorded!');
    await expect(panelA).toContainText('Unaided Transfer: Not yet earned');

    // Return to Set 1 summary and launch Fresh Set 2 via keyboard
    const backSummaryBtn = panelA.getByRole('button', { name: 'Back to Set Summary' });
    await tabUntilFocused(pageA, backSummaryBtn);
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('heading', { name: /Stage 3: Set 1 Complete/i })).toBeVisible();

    const startSet2Btn = panelA.getByRole('button', { name: /Start Fresh Transfer Set \(Set 2\)/i });
    await tabUntilFocused(pageA, startSet2Btn);
    await pageA.keyboard.press('Enter');

    // Genuinely new Set 2 Item 0 (Solar Observatory Mirrors: 1/12 vs 1/2), zero answer/hint leaks
    await expect(panelA.getByRole('heading', { name: 'Stage 3: Unaided Fraction Transfer' })).toBeVisible();
    await expect(panelA).toContainText('Solar Observatory Mirrors');
    await expect(panelA).toContainText('1/12 mirror');
    await expect(panelA).toContainText('1/2 mirror');
    expect(await panelA.innerText()).not.toContain('Splitting a whole mirror into 2 halves');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Wrong first answer on Solar Observatory Mirrors -> nav away & back, reload, check tab B -> still recorded as wrong/practice
    const solarRadios = panelA.locator('input[type="radio"]');
    await tabUntilFocused(pageA, solarRadios.first());
    await pageA.keyboard.press('Space');
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('alert')).toContainText('Assisted Practice Recorded');

    await panelA.getByRole('button', { name: '1. Explore Fraction Lab' }).focus();
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('heading', { name: /Stage 1:/i })).toBeVisible();
    await panelA.getByRole('button', { name: '3. Unaided Transfer' }).click();
    await expect(panelA.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    await pageA.reload();
    await expect(panelA).toContainText('Solar Observatory Mirrors');
    await expect(panelA.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    await pageB.bringToFront();
    await expect.poll(() => panelB.innerText()).toContain('Solar Observatory Mirrors');
    await expect(panelB.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    // Correcting Solar Observatory Mirrors after earlier wrong attempt remains practice-only
    await pageA.bringToFront();
    await panelA.getByRole('heading', { name: 'Stage 3: Unaided Fraction Transfer' }).focus();
    await tabUntilFocused(pageA, panelA.locator('input[type="radio"]').first());
    await pageA.keyboard.press('ArrowDown');
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA).toContainText('Assisted Practice Recorded!');
    await expect(panelA).toContainText('Unaided Transfer: Not yet earned');

    // Advance by keyboard to fresh Set 2 Item 1 (Botanical Seed Trays: 1/11 vs 1/15) and earn evidence once unhinted
    const nextFreshBtn = panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    await tabUntilFocused(pageA, nextFreshBtn);
    await pageA.keyboard.press('Enter');

    await expect(panelA).toContainText('Botanical Seed Trays');
    await expect(panelA).toContainText('1/11 tray');
    await expect(panelA).toContainText('1/15 tray');
    expect(await panelA.innerText()).not.toContain('Sharing the same tray width across 11 lanes');

    await tabUntilFocused(pageA, panelA.locator('input[type="radio"]').first());
    await pageA.keyboard.press('Space');
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');

    await expect(panelA.getByRole('status').filter({ hasText: 'Unaided Transfer Evidence Earned!' })).toBeVisible();
    await expect(panelA).toContainText('Unaided Transfer: Verified (1/1)');

    // Close both tabs and open cold third tab -> evidence and assisted practice persist durably
    await Promise.all([pageA.close(), pageB.close()]);
    const pageC = await context.newPage();
    await pageC.setViewportSize({ width: 390, height: 844 });
    await pageC.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelC = pageC.locator('#arena-panel-lab2d');
    await expect(panelC).toContainText('Botanical Seed Trays');
    await expect(panelC).toContainText('Unaided Transfer: Verified (1/1)');
    expect(await pageC.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    await context.close();
  });

  test('P1: two-tab advancement around 4th item converges on cold reopen, blocks stale regression & honors reset', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await pageA.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelA = pageA.locator('#arena-panel-lab2d');

    // Bring Tab A to Set 1 Item 4 (Pottery Studio Clay Blocks) with hint open
    await panelA.getByRole('button', { name: 'Continue to Guided Comparison' }).click();
    await panelA.locator('input[name="guided-unit-fraction"]').first().check();
    await panelA.getByRole('button', { name: 'Check Comparison' }).click();
    await panelA.getByRole('button', { name: 'Continue to Unaided Transfer' }).click();
    for (let i = 0; i < 3; i++) {
      await panelA.getByRole('button', { name: /Optional Hint/i }).click();
      await panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' }).click();
    }
    await expect(panelA).toContainText('Pottery Studio Clay Blocks');
    await panelA.getByRole('button', { name: /Optional Hint/i }).click();
    await expect(panelA.getByRole('note')).toContainText('Hint (Assisted Practice)');

    // Open Tab B in the same state (at Pottery Studio item 4)
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelB = pageB.locator('#arena-panel-lab2d');
    await expect(panelB).toContainText('Pottery Studio Clay Blocks');

    // Concurrent advance past 4th item across both tabs, then immediate close -> cold Tab C converges to Set 1 Complete
    const nextBtnA = panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    const nextBtnB = panelB.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    await Promise.all([
      nextBtnA.evaluate((el) => (el as HTMLButtonElement).click()),
      nextBtnB.evaluate((el) => (el as HTMLButtonElement).click()),
    ]);
    await Promise.all([pageA.close(), pageB.close()]);

    const pageC = await context.newPage();
    await pageC.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelC = pageC.locator('#arena-panel-lab2d');
    await expect(panelC.getByRole('heading', { name: /Stage 3: Set 1 Complete/i })).toBeVisible();
    await expect(panelC).not.toContainText('Hint (Assisted Practice):');

    // Open stale Tab D on Set 1 Complete while Tab C starts Set 2 -> stale Tab D cannot revert Set 2 back to Set 1
    const pageD = await context.newPage();
    await pageD.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelD = pageD.locator('#arena-panel-lab2d');
    await expect(panelD.getByRole('heading', { name: /Stage 3: Set 1 Complete/i })).toBeVisible();

    await panelC.getByRole('button', { name: /Start Fresh Transfer Set/i }).click();
    await expect(panelC).toContainText('Solar Observatory Mirrors');

    // Stale Tab D switches stages -> once synced/reloaded, learner stays cleanly on Solar Observatory Mirrors (Set 2)
    await pageD.getByRole('button', { name: '1. Explore Fraction Lab' }).click();
    await pageD.getByRole('button', { name: '3. Unaided Transfer' }).click();
    await expect(panelD).toContainText('Solar Observatory Mirrors');

    await pageC.reload();
    await expect(panelC).toContainText('Solar Observatory Mirrors');

    // Intentional reset in Tab C while Tab D is stale -> close both -> cold Tab E starts clean at Stage 1
    await pageC.getByRole('button', { name: 'Reset learning progress' }).click();
    await pageC.getByRole('button', { name: 'Confirm reset learning progress' }).click();
    await expect.poll(() => panelC.innerText()).toContain('Stage 1:');
    await Promise.all([pageC.close(), pageD.close()]);

    const pageE = await context.newPage();
    await pageE.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelE = pageE.locator('#arena-panel-lab2d');
    await expect(panelE.getByRole('heading', { name: /Stage 1:/i })).toBeVisible();
    await expect(panelE.getByRole('button', { name: /3\. Unaided Transfer/i })).toHaveAttribute('aria-disabled', 'true');
    await expect(panelE).toContainText('Assisted Practice: 0');
    await expect(panelE).toContainText('Unaided Transfer: Not yet earned');

    await context.close();
  });

  test('P1: Set 3 generated ID stability & Multi-Part item bank outcomes (2/3 > 3/5, 3/4 = 6/8, 2/5 < 5/8, 3/5 < 2/3)', async ({
    page,
  }) => {
    await page.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panel = page.locator('#arena-panel-lab2d');

    // Baseline check: advance Unit Fractions through Set 1 & Set 2 into Set 3 and confirm stable generated ID after reload
    await panel.getByRole('button', { name: 'Continue to Guided Comparison' }).click();
    await panel.locator('input[name="guided-unit-fraction"]').first().check();
    await panel.getByRole('button', { name: 'Check Comparison' }).click();
    await panel.getByRole('button', { name: 'Continue to Unaided Transfer' }).click();
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 4; i++) {
        await panel.getByRole('button', { name: /Optional Hint/i }).click();
        await panel.getByRole('button', { name: 'Load Fresh Transfer Problem' }).click();
      }
      await expect(panel.getByRole('heading', { name: new RegExp(`Stage 3: Set ${s + 1} Complete`) })).toBeVisible();
      await panel.getByRole('button', { name: /Start Fresh Transfer Set/i }).click();
    }

    await expect(panel).toContainText('Set 3 • Item 1 of 4');
    const genRadioNameBeforeReload = await panel.locator('input[type="radio"]').first().getAttribute('name');
    expect(genRadioNameBeforeReload).toMatch(/^transfer-item-transfer-gen-s2-i0-/);

    await page.reload();
    await expect(panel).toContainText('Set 3 • Item 1 of 4');
    await expect(panel.locator('input[type="radio"]').first()).toHaveAttribute('name', genRadioNameBeforeReload!);

    // Solve Set 3 Unit item -> earns Unit-Fraction Transfer, while Multi-Part & Equivalence remains unearned
    await panel.locator('input[type="radio"]').nth(1).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel).toContainText('Unit-Fraction Unaided Transfer: Verified (1/1)');
    await expect(panel).toContainText('Multi-Part & Equivalence: Not yet earned');

    // Switch via bridge CTA to Skill 2: Multi-Part & Equivalence
    await panel.getByRole('button', { name: /Continue to Skill 2: Multi-Part & Equivalence/i }).click();
    await expect(panel.getByRole('heading', { name: 'Stage 2: Guided Multi-Part Fraction Comparison' })).toBeVisible();
    await panel.locator('input[name="guided-general-fraction"]').first().check();
    await panel.getByRole('button', { name: 'Check Comparison' }).click();
    await expect(panel.getByRole('alert')).toContainText('2/3 = 4/6 and 5/6 = 5/6');

    await panel.locator('input[name="guided-general-fraction"]').nth(1).check();
    await panel.getByRole('button', { name: 'Check Comparison' }).click();
    await panel.getByRole('button', { name: 'Continue to Multi-Part Transfer' }).click();

    // Item 0: 2/3 > 3/5 (Botanical Mosaic Walkways), zero initial answer leakage, named controls
    await expect(panel).toContainText('Botanical Mosaic Walkways');
    await expect(panel).toContainText('2/3 m');
    await expect(panel).toContainText('3/5 m');
    expect(await panel.innerText()).not.toContain('10/15');
    const radios0 = panel.locator('input[type="radio"]');
    await expect(radios0.nth(0)).toHaveAccessibleName(/2\/3 m > 3\/5 m/);
    await expect(radios0.nth(1)).toHaveAccessibleName(/2\/3 m < 3\/5 m/);
    await expect(radios0.nth(2)).toHaveAccessibleName(/2\/3 m = 3\/5 m/);

    await radios0.nth(0).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Unaided Transfer Evidence Earned!' })).toContainText('10/15 > 9/15');
    await expect(panel).toContainText('Multi-Part & Equivalence: Verified (1/1)');
    expect(await getHudXp(page)).toBe(0);

    // Advance to Item 1: 3/4 = 6/8 (exact equivalence acceptance, zero duplicate evidence)
    await panel.getByRole('button', { name: 'Practice Another Fresh Item' }).click();
    await expect(panel).toContainText('Greenhouse Skylight Panels');
    expect(await panel.innerText()).not.toContain('both equal 6/8');
    await panel.locator('input[type="radio"]').nth(2).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'already recorded (1/1)' })).toContainText('3/4 panel = 6/8 panel!');
    expect(await getHudXp(page)).toBe(0);

    // Advance to Item 2: 2/5 < 5/8 (denominator-alone trap: explains wrong > via equivalent partitions)
    await panel.getByRole('button', { name: 'Practice Another Fresh Item' }).click();
    await expect(panel).toContainText('Orchard Cider Casks');
    await panel.locator('input[type="radio"]').nth(0).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel.getByRole('alert')).toContainText('16/40 and 5/8 = 25/40');
    await panel.locator('input[type="radio"]').nth(1).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Assisted Practice Recorded!' })).toBeVisible();

    // Advance to Item 3: 3/5 < 2/3 (reverse comparison exact acceptance; same pair stays practice-only)
    await panel.getByRole('button', { name: 'Load Fresh Transfer Problem' }).click();
    await expect(panel).toContainText('Timber Boatyard Beams');
    expect(await panel.innerText()).not.toContain('9/15 < 10/15');
    await panel.locator('input[type="radio"]').nth(1).check();
    await panel.getByRole('button', { name: 'Submit Transfer Answer' }).click();
    await expect(panel.getByRole('status').filter({ hasText: 'Assisted Practice Recorded!' })).toContainText('3/5 m < 2/3 m!');
    await expect(panel).toContainText('Multi-Part & Equivalence: Verified (1/1)');
    expect(await getHudXp(page)).toBe(0);
  });

  test('P1: 390x844 keyboard Multi-Part wrong/hinted item stays practice across nav/reload/2 tabs, two-tab next item converges & fresh pair earns evidence', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.goto('/?topic=g35-fractions-decimals&step=lab2d');

    const panelA = pageA.locator('#arena-panel-lab2d');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Strictly by keyboard: select Skill 2, go Guided, solve 2/3 < 5/6, enter Stage 3
    const skill2Btn = panelA.getByRole('button', { name: /Skill 2: Multi-Part & Equivalence/i });
    await skill2Btn.focus();
    await pageA.keyboard.press('Enter');
    await expect(skill2Btn).toHaveAttribute('aria-pressed', 'true');

    const toGuidedBtn = panelA.getByRole('button', { name: /Continue to Guided Multi-Part Comparison/i });
    await panelA.getByRole('button', { name: '1. Explore Fraction Lab' }).focus();
    await tabUntilFocused(pageA, toGuidedBtn);
    await pageA.keyboard.press('Enter');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    const guidedRadios = panelA.locator('input[name="guided-general-fraction"]');
    await tabUntilFocused(pageA, guidedRadios.first());
    await pageA.keyboard.press('ArrowDown');
    await expect(guidedRadios.nth(1)).toBeChecked();
    await tabUntilFocused(pageA, panelA.getByRole('button', { name: 'Check Comparison' }));
    await pageA.keyboard.press('Enter');
    await expect(panelA).toContainText('2/3 tart < 5/6 tart!');

    const toTransferBtn = panelA.getByRole('button', { name: 'Continue to Multi-Part Transfer' });
    await tabUntilFocused(pageA, toTransferBtn);
    await pageA.keyboard.press('Enter');

    // Stage 3 Item 0 (2/3 > 3/5): unspoiled initial state at 390x844
    await expect(panelA).toContainText('Botanical Mosaic Walkways');
    expect(await panelA.innerText()).not.toContain('10/15');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    // Keyboard wrong comparison (2/3 < 3/5)
    const submitBtnA = panelA.getByRole('button', { name: 'Submit Transfer Answer' });
    const item0Radios = panelA.locator('input[type="radio"]');
    await tabUntilFocused(pageA, item0Radios.first());
    await pageA.keyboard.press('ArrowDown');
    await expect(item0Radios.nth(1)).toBeChecked();
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');

    await expect(panelA.getByRole('alert')).toContainText('10/15 and 3/5 = 9/15');
    await expect(panelA).toContainText('Multi-Part & Equivalence: Not yet earned');

    // Navigate away to Explore Lab and back, reload A, and open second tab B -> wrong attempt remains recorded
    await panelA.getByRole('button', { name: '1. Explore Fraction Lab' }).focus();
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('heading', { name: /Stage 1:/i })).toBeVisible();
    await panelA.getByRole('button', { name: '3. Multi-Part & Equivalence Transfer' }).focus();
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    await pageA.reload();
    await expect(panelA).toContainText('Botanical Mosaic Walkways');
    await expect(panelA.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    const pageB = await context.newPage();
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelB = pageB.locator('#arena-panel-lab2d');
    await expect(panelB).toContainText('Botanical Mosaic Walkways');
    await expect(panelB.getByRole('note')).toContainText('Earlier Wrong Attempt Recorded (Practice Only)');

    // Replaying exact answer (2/3 > 3/5) on A adds zero evidence and zero XP
    await panelA.getByRole('heading', { name: /Stage 3: Multi-Part/i }).focus();
    await tabUntilFocused(pageA, panelA.locator('input[type="radio"]').first());
    await pageA.keyboard.press('Space');
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA).toContainText('Assisted Practice Recorded!');
    await expect(panelA).toContainText('Multi-Part & Equivalence: Not yet earned');
    expect(await getHudXp(pageA)).toBe(0);

    // Concurrent/convergent Load Fresh Transfer Problem across A and B -> both converge on 3/4 = 6/8
    const nextBtnA = panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    const nextBtnB = panelB.getByRole('button', { name: 'Load Fresh Transfer Problem' });
    await Promise.all([
      nextBtnA.evaluate((el) => (el as HTMLButtonElement).click()),
      nextBtnB.evaluate((el) => (el as HTMLButtonElement).click()),
    ]);
    await expect.poll(() => panelA.innerText()).toContain('Greenhouse Skylight Panels');
    await expect.poll(() => panelB.innerText()).toContain('Greenhouse Skylight Panels');

    await pageA.reload();
    await expect(panelA).toContainText('Greenhouse Skylight Panels');

    // Hint 3/4 = 6/8 on A -> propagates to B -> advance by keyboard to fresh 2/5 vs 5/8
    const hintBtnA = panelA.getByRole('button', { name: /Optional Hint/i });
    await panelA.getByRole('heading', { name: /Stage 3: Multi-Part/i }).focus();
    await tabUntilFocused(pageA, hintBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('note')).toContainText('Hint (Assisted Practice)');
    await expect.poll(() => panelB.innerText()).toContain('Hint (Assisted Practice)');

    await tabUntilFocused(pageA, panelA.getByRole('button', { name: 'Load Fresh Transfer Problem' }));
    await pageA.keyboard.press('Enter');

    // Orchard Cider Casks (2/5 < 5/8): solve unhinted on first attempt by keyboard -> earns Multi-Part evidence only!
    await expect(panelA).toContainText('Orchard Cider Casks');
    expect(await panelA.innerText()).not.toContain('16/40');
    expect(await pageA.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    const ciderRadios = panelA.locator('input[type="radio"]');
    await tabUntilFocused(pageA, ciderRadios.first());
    await pageA.keyboard.press('ArrowDown');
    await expect(ciderRadios.nth(1)).toBeChecked();
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');

    await expect(panelA.getByRole('status').filter({ hasText: 'Unaided Transfer Evidence Earned!' })).toContainText('16/40 < 25/40');
    await expect(panelA).toContainText('Unit-Fraction Unaided Transfer: Not yet earned');
    await expect(panelA).toContainText('Multi-Part & Equivalence: Verified (1/1)');
    expect(await getHudXp(pageA)).toBe(0);

    // Replaying Orchard Cider Casks cannot grant duplicate XP or duplicate rewards
    await panelA.getByRole('heading', { name: /Stage 3: Multi-Part/i }).focus();
    await tabUntilFocused(pageA, panelA.locator('input[type="radio"]').nth(1));
    await tabUntilFocused(pageA, submitBtnA);
    await pageA.keyboard.press('Enter');
    await expect(panelA.getByRole('status').filter({ hasText: 'Assisted Practice Recorded!' })).toBeVisible();
    await expect(panelA).toContainText('Multi-Part & Equivalence: Verified (1/1)');
    expect(await getHudXp(pageA)).toBe(0);

    // Close both tabs and verify durable persistence on cold third tab at 390x844
    await Promise.all([pageA.close(), pageB.close()]);
    const pageC = await context.newPage();
    await pageC.setViewportSize({ width: 390, height: 844 });
    await pageC.goto('/?topic=g35-fractions-decimals&step=lab2d');
    const panelC = pageC.locator('#arena-panel-lab2d');
    await expect(panelC).toContainText('Orchard Cider Casks');
    await expect(panelC).toContainText('Unit-Fraction Unaided Transfer: Not yet earned');
    await expect(panelC).toContainText('Multi-Part & Equivalence: Verified (1/1)');
    expect(await pageC.evaluate(() => document.documentElement.scrollWidth <= 390)).toBe(true);

    await context.close();
  });
});
