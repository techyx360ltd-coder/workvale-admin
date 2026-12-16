/** Resolve the display URL for a platform integration logo. */
export function resolveIntegrationLogoSrc(input: {
  logoUrl?: string | null;
  logoKey?: string | null;
}): string | null {
  const url = input.logoUrl?.trim();
  if (url) return url;

  const key = input.logoKey?.trim().replace(/^\/+/, "");
  if (key && /\.(png|jpe?g|webp|svg)$/i.test(key)) {
    return `/brands-logos/${key}`;
  }
  return null;
}
