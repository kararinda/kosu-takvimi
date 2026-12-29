const P = {
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  srch: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  dn: '<path d="M6 9l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  inf: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>',
  list: '<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  me: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9h16M9 15l2 2 4-4"/>',
  l: '<path d="M15 5l-7 7 7 7"/>',
  r: '<path d="M9 5l7 7-7 7"/>',
  ck: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  pl: '<path d="M12 5v14M5 12h14"/>',
  tr: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  cp: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  ayr: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
} as const
export type Simge = keyof typeof P
/** Satır içi SVG simge */
export const ic = (n: Simge): string => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`
