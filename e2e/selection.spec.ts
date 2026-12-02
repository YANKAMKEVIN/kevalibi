import { expect, type Page, test } from '@playwright/test';
import { skipBriefing, startFirstCase } from './helpers';

/** Glisse le pointeur en travers de l'écran, comme un doigt qui balaie le récit, et rend le texte surligné. */
async function balayer(page: Page): Promise<string> {
  const { width, height } = page.viewportSize()!;
  await page.evaluate(() => getSelection()?.removeAllRanges());
  await page.mouse.move(8, height * 0.25);
  await page.mouse.down();
  await page.mouse.move(width - 8, height * 0.75, { steps: 12 });
  await page.mouse.up();
  return page.evaluate(() => getSelection()?.toString() ?? '');
}

test('glisser sur le récit ne surligne aucun texte', async ({ page }) => {
  await startFirstCase(page);
  expect(await balayer(page), 'briefing').toBe('');
  await skipBriefing(page);
  expect(await balayer(page), 'enquête').toBe('');
});
