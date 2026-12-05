import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOAD_GUARD_KEY = 'sabbah_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror')
  );
}

function trySafeSessionReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    const lastAt = raw ? Number(raw) : 0;
    const now = Date.now();
    if (Number.isFinite(lastAt) && now - lastAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

async function importWithRetry<T>(importer: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await importer();
    } catch (error) {
      lastError = error;
      if (!isDynamicImportError(error) || attempt === retries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }

  if (isDynamicImportError(lastError) && trySafeSessionReload()) {
    return new Promise<T>(() => {
      // Keep Suspense pending briefly while the page reloads cleanly
    });
  }

  throw lastError;
}

type AnyReactComponent = ComponentType<any>;

export function lazyNamed<
  TModule extends Record<string, unknown>,
  TKey extends keyof TModule,
>(
  importer: () => Promise<TModule>,
  exportName: TKey
): LazyExoticComponent<TModule[TKey] extends AnyReactComponent ? TModule[TKey] : never> {
  return lazy(() =>
    importWithRetry(importer).then((mod) => ({
      default: mod[exportName] as TModule[TKey] extends AnyReactComponent ? TModule[TKey] : never,
    }))
  );
}
