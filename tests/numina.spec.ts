import { test, expect, Page } from '@playwright/test';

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

async function setRangeValue(locator: ReturnType<Page['locator']>, value: number) {
  await locator.evaluate((el, val) => {
    const input = el as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(val));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

test.describe('NUMINA Cross-Tab Persistence, Campaign Sync & Keyboard Accessibility', () => {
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

    // Trigger exploration click in Page B and repeated clicks in both tabs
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

    // Switch to Campaign in A while B changes steps, opens K-12 Atlas, and explores
    await pageA.locator('button[aria-label^="Mode:"]').click();
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    // Locked fractions closes in B; B performs ordinary navigation in Atlas & Learn without hurting XP or mode
    await pageB.getByRole('button', { name: 'K–12 Atlas' }).click();
    await pageB.getByRole('button', { name: 'Launch Arena' }).first().click();
    await pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i }).click();

    await pageA.reload();
    expect(await getHudXp(pageA)).toBe(30);
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    // Intentional reset in A wipes durable progress to 0 XP while keeping Campaign mode
    await pageA.getByRole('button', { name: 'Reset learning progress' }).click();
    await pageA.getByRole('button', { name: 'Confirm reset learning progress' }).click();

    await expect.poll(() => getHudXp(pageA)).toBe(0);
    await expect.poll(() => getHudXp(pageB)).toBe(0);
    expect(await getHudMode(pageA)).toBe('Campaign Lock');

    // Stale tab navigation after reset must NOT repopulate pre-reset 30 XP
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

    // Page A solves Mission 1 (47 = 4 boxes + 7 ones) & Mission 2 (62 = 6 boxes + 2 ones)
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

    // Page B concurrently solves Mission 3 (235 = 2 crates + 3 boxes + 5 ones)
    await pageB.getByRole('button', { name: 'Mission 3' }).click();
    await setRangeValue(pageB.getByRole('slider', { name: '100-Crates' }), 2);
    await setRangeValue(pageB.getByRole('slider', { name: '10-Boxes' }), 3);
    await setRangeValue(pageB.getByRole('slider', { name: 'Loose Ones' }), 5);
    await pageB.getByRole('button', { name: /Lock In & Test Calibration/i }).click();

    // 3 stages (45 XP) + Quest Complete (20 XP) + 1st Star (30 XP) = 95 XP total
    await expect.poll(() => getHudXp(pageA)).toBe(95);
    await expect.poll(() => getHudXp(pageB)).toBe(95);

    // Switching to Campaign unlocks downstream topic k2-addition-subtraction because k2-counting-place-value has 1 star
    await pageA.locator('button[aria-label^="Mode:"]').click();
    await pageA.goto('/?topic=k2-addition-subtraction&step=lab2d');
    expect(await getHudMode(pageA)).toBe('Campaign Lock');
    await expect(pageA.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await context.close();
  });

  test('P1: cross-tab Campaign lock closes B, preserves Campaign after B nav/reload, ignores mode param, and copies clean share link', async ({
    browser,
  }) => {
    const context = await browser.newContext();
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
      .getByRole('button', { name: /Start Next Prerequisite: Counting, Subitizing & Base-10 Place Value/i })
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

    // Switch back to Free Explore in A -> B restores access; Share Link has only topic and step
    await pageA.locator('button[aria-label^="Mode:"]').click();
    await pageB.goto('/?topic=g35-fractions-decimals&step=lab2d&mode=campaign');
    expect(await getHudMode(pageB)).toBe('Free Explore');
    expect(pageB.url()).toBe('http://127.0.0.1:4174/?topic=g35-fractions-decimals&step=lab2d');
    await expect(pageB.getByRole('tab', { name: /2\. 2D Animation Lab/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await pageB.getByRole('button', { name: /Copy share link for Fractions/i }).click();
    const copied = await pageB.evaluate(() => navigator.clipboard.readText());
    const parsedUrl = new URL(copied);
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

    // Verify tab-to-tabpanel association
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

    // Focus 2D Animation Lab and press ArrowRight -> selects & focuses 3D Spatial Studio
    await tabLab2d.focus();
    await expect(tabLab2d).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tabStudio3d).toBeFocused();
    await expect(tabStudio3d).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-studio3d')).toBeVisible();
    await expect.poll(() => page.url()).toContain('step=studio3d');

    // End -> selects & focuses Game Arena
    await page.keyboard.press('End');
    await expect(tabChallenge).toBeFocused();
    await expect(tabChallenge).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-challenge')).toBeVisible();

    // ArrowRight wraps to Learn & Scenarios
    await page.keyboard.press('ArrowRight');
    await expect(tabLearn).toBeFocused();
    await expect(tabLearn).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#arena-panel-learn')).toBeVisible();

    // ArrowLeft wraps back to Game Arena
    await page.keyboard.press('ArrowLeft');
    await expect(tabChallenge).toBeFocused();
    await expect(tabChallenge).toHaveAttribute('aria-selected', 'true');

    // Home jumps to Learn & Scenarios
    await page.keyboard.press('Home');
    await expect(tabLearn).toBeFocused();
    await expect(tabLearn).toHaveAttribute('aria-selected', 'true');
  });

  test('P0 math recheck: 50.0% & 38.8% errors, 280° & 360° 3D volumes, 2D 4.65 integral, and unspoiled Fraction Mission 1', async ({
    page,
  }) => {
    await page.goto('/?topic=g35-fractions-decimals&step=challenge');

    // Mission 1: neither visible prompt nor gauge/slider aria-labels reveal 4/6 / 4 scoops / four initially
    const missionPanel = page.locator('#arena-panel-challenge');
    const initialText = await missionPanel.innerText();
    expect(initialText).toContain('2/3');
    expect(initialText).toContain('1/6');
    expect(initialText).not.toMatch(/4\/6|\b4\s*scoops\b|\bfour\b/i);
    const gaugeAria = await missionPanel
      .locator('[role="status"][aria-label*="Live Simulation Gauge"]')
      .getAttribute('aria-label');
    expect(gaugeAria ?? '').not.toMatch(/4\/6|\b4\s*scoops\b|\bfour\b/i);

    // Reveal hint & submit 4 scoops -> passes
    await missionPanel.getByRole('button', { name: /Conceptual Hint/i }).click();
    await expect(missionPanel).toContainText('4/6');
    await setRangeValue(missionPanel.getByRole('slider', { name: '1/6-Cup Scoops' }), 4);
    await missionPanel.getByRole('button', { name: /Lock In & Test Calibration/i }).click();
    await expect(missionPanel).toContainText('Target Locked!');

    // Mission 2: 0.375 vs 0.75 -> 50.0% relative error
    await missionPanel.getByRole('button', { name: 'Mission 2' }).click();
    await expect(missionPanel).toContainText('50.0% relative error');

    // Mission 3: 0.52 vs 0.85 -> 38.8% relative error
    await missionPanel.getByRole('button', { name: 'Mission 3' }).click();
    await expect(missionPanel).toContainText('38.8% relative error');

    // Integration 3D studio: 280° -> 24.08 & 360° -> 30.96, plus 2D [0, 3] = 4.65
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
