import { flagUrl } from '../api/data.js';

export function CountryFlag({ cca2, alt = '', size = 'sm' }) {
  const src = flagUrl(cca2);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className={`flag-img flag-${size}`}
      loading="lazy"
    />
  );
}
