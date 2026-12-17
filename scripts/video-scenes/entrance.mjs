// Only the homepage's entrance: the photo's glass in the middle of the screen, the photo
// moving into place, the words and the clouds coming in, then a moment of the page at rest
export { options } from './site.mjs';

export default async function entrance(v) {
  await v.open('/');
  await v.wait(5);
}
