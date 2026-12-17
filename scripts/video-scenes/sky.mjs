// Only the sky: the homepage's clouds, then two of its themes
import { changeSky } from './site.mjs';
export { options } from './site.mjs';

export default async function sky(v) {
  await v.open('/');
  await v.wait(4);
  await changeSky(v, 'ember');
  await changeSky(v, 'porto');
  await v.wait(1);
}
