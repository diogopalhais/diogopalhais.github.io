/**
 * Puts a brand's logo in front of its name in markdown content. A link that points at a
 * known brand is marked with data-brand, and Link (which MDX renders links through) draws
 * the logo; a bolded name gets it here.
 */
import { brandForName, brandForUrl, logoFor } from '../data/brands';

interface Node {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
}

const text = (node: Node): string =>
  node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(text).join('');

function mark(key: string): Node | undefined {
  const logo = logoFor(key);
  if (!logo) return undefined;
  if (logo.kind === 'image') {
    return {
      type: 'element',
      tagName: 'img',
      properties: { className: ['brand__logo', 'brand__logo--image'], src: logo.src, alt: '', width: 16, height: 16, loading: 'lazy', decoding: 'async', ariaHidden: 'true' },
      children: [],
    };
  }
  return {
    type: 'element',
    tagName: 'svg',
    properties: { className: ['brand__logo'], viewBox: '0 0 24 24', ariaHidden: 'true', focusable: 'false', style: `color:${logo.color}` },
    children: [{ type: 'element', tagName: 'path', properties: { d: logo.path, fill: 'currentColor' }, children: [] }],
  };
}

/** Which brand a link or a bolded name stands for */
function brandOf(node: Node): string | undefined {
  if (node.type !== 'element') return undefined;
  if (node.tagName === 'a') {
    const href = String(node.properties?.href ?? '');
    return /^(https?:)?\/\//.test(href) || /^[\w-]+\.[a-z]{2,}/.test(href) ? brandForUrl(href) : undefined;
  }
  // A bolded name on its own (a bolded link is handled as the link)
  if (node.tagName === 'strong' && !node.children?.some((c) => c.tagName === 'a')) return brandForName(text(node));
  return undefined;
}

function walk(node: Node) {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    const key = brandOf(child);
    if (key && child.tagName === 'a') {
      child.properties = { ...child.properties, dataBrand: key };
      walk(child);
      return child;
    }
    const logo = key && mark(key);
    if (!logo) {
      walk(child);
      return child;
    }
    return { type: 'element', tagName: 'span', properties: { className: ['brand'] }, children: [logo, { type: 'text', value: '\u2060' }, child] };
  });
}

export default function rehypeBrands() {
  return (tree: Node) => walk(tree);
}
