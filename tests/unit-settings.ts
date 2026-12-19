import { openTripOptions, openArea } from './app-helpers';
import { expect, type Page } from '@playwright/test';
import { speedNotches } from '../src/travel-time';

/** Chooses units in Settings, where they apply at once, then back to Plan. */
export async function chooseUnits(
  page: Page,
  units: { distance?: string; temperature?: string },
): Promise<void> {
  await openArea(page, 'settings');
  if (units.distance)
    await page.locator('#distance-units').selectOption(units.distance);
  if (units.temperature)
    await page.locator('#temperature-units').selectOption(units.temperature);
  await page.locator('#nav-plan').click();
  await expect(page.locator('#settings-area')).toBeHidden();
}

/**
 * Sets the average speed slider to a speed: the slider moves through the
 * notches of `speedNotches`, so its value is the notch's position.
 */
export async function setSpeed(
  page: Page,
  speed: number,
  units: 'metric' | 'imperial' = 'metric',
): Promise<void> {
  const index = speedNotches(units).indexOf(speed);
  if (index < 0) throw new Error(`${speed} is not a speed notch`);
  await openTripOptions(page);
  await page.locator('#average-speed').fill(String(index));
}
