const base = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export function sitePath(path: string): string {
  return `${base}${path.replace(/^\//, '')}`;
}

export const linkedinUrl = 'https://www.linkedin.com/in/rrdhani/';
// Kosong = link Email di footer disembunyikan.
export const contactEmail = '';
