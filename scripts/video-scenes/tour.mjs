// The homepage as it arrives, the scrapbook opened and leafed through, then the sky changed
import { changeSky, turnPages, word } from './site.mjs';
export { options } from './site.mjs';

export default async function tour(v) {
  await v.open('/');
  await v.wait(4);
  await v.moveTo('[data-home-show="scrapbook"]', { duration: 1.1 });
  await v.click();
  await v.wait(1.6);
  await v.moveTo(word(v, 'open'), { duration: 0.9 });
  await v.click();
  await v.wait(2);
  await turnPages(v, 3);
  await changeSky(v, 'aurora');
  await v.wait(1.5);
}
