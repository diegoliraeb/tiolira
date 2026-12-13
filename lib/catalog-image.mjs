const SITE_ORIGIN = 'https://www.tiolira.com.br';
const SIZES = [320, 640, 960, 1280];

export function catalogImageUrl(src, width) {
  if (typeof src !== 'string' || !src) return src;
  const url = new URL(src, SITE_ORIGIN);
  if (url.origin !== SITE_ORIGIN || url.pathname !== '/api/media' || !url.searchParams.get('path')?.startsWith('images/')) return src;
  url.searchParams.set('w', String(width));
  return `${url.pathname}${url.search}`;
}

export function catalogImageSrcSet(src) {
  if (catalogImageUrl(src, SIZES[0]) === src) return undefined;
  return SIZES.map(width => `${catalogImageUrl(src, width)} ${width}w`).join(', ');
}
