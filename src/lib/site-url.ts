const isWebAddress = (value: string) => URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

/**
 * Where the site lives, for links that must be complete. NEXT_PUBLIC_SITE_URL
 * decides; on Vercel its own production domain stands in. With neither, this is
 * a local copy, so it says so instead of naming a domain that isn't ours.
 */
export function siteUrl(): URL {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const known = [process.env.NEXT_PUBLIC_SITE_URL, vercel && `https://${vercel}`].find((value) => value && isWebAddress(value));
  return new URL("/", known || "http://localhost:3000");
}
