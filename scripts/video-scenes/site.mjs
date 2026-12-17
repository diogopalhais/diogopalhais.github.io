/**
 * What this site's video scenes share: its address, a wallpaper in the clouds' colours, and
 * the steps that are this site's own (the scrapbook's words, the sky's themes). The scenes
 * are recorded with the dp-site-video skill (its record.mjs); see the README.
 */
export const options = {
  url: 'https://diogopalhais.xyz',
  wallpaper: ['#3b3ff0', '#e4503a', '#6aaec4', '#6aaec4'],
};

/** A word under the scrapbook (open, next, back, close) */
export const word = (v, text) => v.page.locator('.scrapbook__word', { hasText: new RegExp(`^${text}$`) });

/** Turns the scrapbook's pages with "next", the cursor resting on it between turns */
export async function turnPages(v, count, { pause = 1.9 } = {}) {
  for (let page = 0; page < count; page++) {
    await v.moveTo(word(v, 'next'), { duration: page ? 0.4 : 0.8 });
    await v.click();
    await v.wait(pause);
  }
}

/** A sparkle on the clouds opens the sky's themes; one is picked, then the list closed (it
    stays open after a pick), as a visitor would, to show the sky whole */
export async function changeSky(v, id) {
  await v.moveTo(v.page.locator('[data-sky-secret]').filter({ visible: true }).last(), { duration: 1 });
  await v.click();
  await v.wait(0.7);
  await v.moveTo(`[data-sky-pick="${id}"]`, { duration: 0.7 });
  await v.click();
  await v.wait(0.6);
  await v.press('Escape');
  await v.wait(1.8);
}
