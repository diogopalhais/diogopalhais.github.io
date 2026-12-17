// The scrapbook from its cover to the end of its first chapter
import { turnPages, word } from './site.mjs';
export { options } from './site.mjs';

export default async function scrapbook(v) {
  await v.open('/#scrapbook');
  await v.wait(1.5);
  await v.moveTo(word(v, 'open'), { duration: 0.9 });
  await v.click();
  await v.wait(2);
  await turnPages(v, 6, { pause: 1.8 });
}
