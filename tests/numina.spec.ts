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
    // 1. Simultaneous distinct lab awards across two tabs -> close both -> cold third tab preserves 30 XP
    {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      const btnA = pageA.getByRole('button', { name: /Record Lab Exploration/i });
      const btnB = pageB.getByRole('button', { name: /Record Lab Exploration/i });
      await expect(btnA).toBeVisible();
      await expect(btnB).toBeVisible();

      await Promise.all([btnA.click(), btnB.click()]);
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      expect(await getHudXp(pageC)).toBe(30);
      await expect(pageC.getByRole('button', { name: /Lab Exploration Recorded/i })).toBeVisible();

      await pageC.goto('/?topic=g35-fractions-decimals&step=lab2d');
      expect(await getHudXp(pageC)).toBe(30);
      await expect(pageC.getByRole('button', { name: /Lab Exploration Recorded/i })).toBeVisible();
      await context.close();
    }

    // 2. Simultaneous same-lab award across two tabs -> close both -> cold third tab preserves 15 XP
    {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=k2-counting-place-value&step=lab2d');

      const btnA = pageA.getByRole('button', { name: /Record Lab Exploration/i });
      const btnB = pageB.getByRole('button', { name: /Record Lab Exploration/i });
      await Promise.all([btnA.click(), btnB.click()]);
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      expect(await getHudXp(pageC)).toBe(15);
      await context.close();
    }

    // 3. Intentional reset while another tab is stale -> close both -> cold reload stays 0 XP
    {
      const context = await browser.newContext();
      const pageA = await context.newPage();
      const pageB = await context.newPage();

      await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
      await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d');

      await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
      await expect.poll(() => getHudXp(pageB)).toBe(15);

      await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
      await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();
      await expect.poll(() => getHudXp(pageA)).toBe(0);

      // Stale tab B closes right alongside A
      await Promise.all([pageA.close(), pageB.close()]);

      const pageC = await context.newPage();
      await pageC.goto('/?topic=k2-counting-place-value&step=lab2d');
      expect(await getHudXp(pageC)).toBe(0);
      await expect(pageC.getByRole('button', { name: /Record Lab Exploration/i })).toBeVisible();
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

      // Lab award propagates via StorageEvent
      await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
      await expect.poll(() => getHudXp(pageB)).toBe(15);

      // Second lab award propagates back via StorageEvent
      await pageB.getByRole('button', { name: /Record Lab Exploration/i }).click();
      await expect.poll(() => getHudXp(pageA)).toBe(30);

      // Campaign switch propagates via StorageEvent and closes locked Fractions in B
      await pageA.locator('button[aria-label^="Mode:"]').click();
      await expect.poll(() => getHudMode(pageB)).toBe('Campaign Lock');
      await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveCount(0);

      // Intentional reset propagates via StorageEvent to B
      await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
      await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();
      await expect.poll(() => getHudXp(pageB)).toBe(0);
      expect(await getHudMode(pageB)).toBe('Campaign Lock');

      await context.close();
    }
  });

  test('P0: duplicate one-time lab award across two tabs totals 15 XP across repeats and reloads', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await pageA.goto('/?topic=k2-counting-place-value&step=lab2d');
    await pageB.goto('/?topic=k2-counting-place-value&step=lab2d');

    await pageA.getByRole('button', { name: /Record Lab Exploration/i }).click();
    await expect.poll(() => getHudXp(pageA)).toBe(15);

    await pageB.getByRole('button', { name: /Lab Exploration/i }).click();
    await pageA.getByRole('button', { name: /Lab Exploration/i }).click();
    await pageB.getByRole('button', { name: /Lab Exploration/i }).click();

    await expect.poll(() => getHudXp(pageA)).toBe(15);
    await expect.poll(() => getHudXp(pageB)).toBe(15);

    await pageA.reload();
    await pageB.reload();
    expect(await getHudXp(pageA)).toBe(15);
    expect(await getHudXp(pageB)).toBe(15);

    await context.close();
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
});
