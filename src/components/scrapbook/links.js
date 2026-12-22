/**
 * Where a link typed by hand goes: a page of this site (/work/, #scrapbook/media), another
 * site (https:// is added when it's left out), or an email address. Null for anything else,
 * so nothing but these can ever be a link in the book.
 */
export function linkTo(raw) {
  const text = (raw ?? '').trim();
  if (/^(https?:\/\/|mailto:|tel:)\S+$/i.test(text)) return text;
  if (/^(\/(?!\/)|#)\S*$/.test(text)) return text;
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(text)) return `mailto:${text}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#:]\S*)?$/.test(text)) return `https://${text}`;
  return null;
}

/** A link's attributes: another site opens in a tab of its own */
export function linkProps(raw) {
  const href = linkTo(raw);
  if (!href) return null;
  return /^https?:/i.test(href)
    ? { href, target: '_blank', rel: 'noopener noreferrer' }
    : { href };
}
