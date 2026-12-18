/**
 * Address of the website's API. On saadanqasmani.com (and in local
 * development) IRIS is served by the site, so a relative path works. The
 * downloaded apps (Android, Windows) load IRIS from inside the app, so they
 * call the live site by its full address.
 */
const SITE = 'https://www.saadanqasmani.com';

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean }; iris?: unknown };
  return Boolean(w.Capacitor?.isNativePlatform?.() || w.iris || window.location.protocol === 'file:');
}

export function siteApi(path: string): string {
  return isNativeApp() ? `${SITE}${path}` : path;
}
