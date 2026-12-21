export const PRODUCTION_HTTPS_URL =
  'https://ais-pre-kajzyj2qntgdy2hb6r4pay-403714388105.europe-west2.run.app';

export function isLocalHostName(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '[::1]' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local')
  );
}

export interface EnsureHttpsOptions {
  allowLocalHttp?: boolean;
}

/**
 * Normalizes a URL string to strict HTTPS while blocking unsafe schemes
 * (`javascript:`, `data:`, `vbscript:`, `file:`).
 * Upgrades `http:` -> `https:` unless `allowLocalHttp` is true on a local hostname.
 */
export function ensureHttpsUrl(
  rawUrl: string | null | undefined,
  options: EnsureHttpsOptions = {}
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (parsed.protocol === 'http:') {
      if (options.allowLocalHttp && isLocalHostName(parsed.hostname)) {
        return parsed.toString();
      }
      parsed.protocol = 'https:';
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the active, valid HTTPS URL for the application.
 * Uses the current browser origin (upgraded to https:// for non-local hosts),
 * falling back to `VITE_PUBLIC_APP_URL` or the deployed production HTTPS URL.
 */
export function getAppHttpsUrl(pathOrHash = ''): string {
  const configured = ensureHttpsUrl(
    import.meta.env?.VITE_PUBLIC_APP_URL as string | undefined
  );

  let base = configured || PRODUCTION_HTTPS_URL;

  if (typeof window !== 'undefined' && window.location) {
    const { origin, hostname } = window.location;
    if (origin && hostname && !isLocalHostName(hostname)) {
      const upgraded = ensureHttpsUrl(origin);
      if (upgraded) {
        base = upgraded.replace(/\/+$/, '');
      }
    }
  } else {
    base = base.replace(/\/+$/, '');
  }

  base = base.replace(/\/+$/, '');

  if (!pathOrHash) {
    return `${base}/`;
  }

  if (pathOrHash.startsWith('#')) {
    return `${base}/${pathOrHash}`;
  }

  const cleanPath = pathOrHash.startsWith('/') ? pathOrHash : `/${pathOrHash}`;
  return `${base}${cleanPath}`;
}

/**
 * Returns the current route's shareable HTTPS URL including a safe hash route if present.
 */
export function getCurrentShareableHttpsUrl(): string {
  if (typeof window === 'undefined' || !window.location) {
    return getAppHttpsUrl();
  }
  const rawHash = window.location.hash || '';
  const safeHash = /^#\/[a-zA-Z0-9/?=&_-]*$/.test(rawHash) ? rawHash : '';
  return getAppHttpsUrl(safeHash);
}

/**
 * Synchronizes canonical and OpenGraph URL tags in `<head>` to the active HTTPS URL,
 * and enables `upgrade-insecure-requests` when the document is served over HTTPS.
 */
export function syncHttpsHeadMetadata(): void {
  if (typeof document === 'undefined') return;

  const canonicalUrl = getAppHttpsUrl();

  let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.rel = 'canonical';
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;

  let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (!ogUrlMeta) {
    ogUrlMeta = document.createElement('meta');
    ogUrlMeta.setAttribute('property', 'og:url');
    document.head.appendChild(ogUrlMeta);
  }
  ogUrlMeta.content = canonicalUrl;

  if (
    typeof window !== 'undefined' &&
    window.location?.protocol === 'https:' &&
    !document.querySelector('meta[http-equiv="Content-Security-Policy"]')
  ) {
    const cspMeta = document.createElement('meta');
    cspMeta.httpEquiv = 'Content-Security-Policy';
    cspMeta.content = 'upgrade-insecure-requests';
    document.head.appendChild(cspMeta);
  }
}

/**
 * Upgrades plain `http://` access to `https://` on non-local hosts and syncs HTTPS metadata.
 */
export function enforceHttpsInBrowser(): void {
  if (typeof window === 'undefined' || !window.location) return;

  const { protocol, hostname, href } = window.location;
  if (protocol === 'http:' && hostname && !isLocalHostName(hostname)) {
    const upgraded = ensureHttpsUrl(href);
    if (upgraded && upgraded !== href) {
      window.location.replace(upgraded);
      return;
    }
  }

  syncHttpsHeadMetadata();
}
