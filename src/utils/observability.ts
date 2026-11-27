export type ObservabilityLevel = 'info' | 'warn' | 'error';

export type ObservabilityCategory =
  | 'lifecycle'
  | 'navigation'
  | 'storage'
  | 'rollback'
  | 'audio'
  | 'api'
  | 'firestore'
  | 'ui'
  | 'performance';

export interface ObservabilityEvent {
  id: string;
  timestamp: number;
  level: ObservabilityLevel;
  category: ObservabilityCategory;
  name: string;
  message?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface ObservabilityHealthSummary {
  initialized: boolean;
  totalEvents: number;
  errorCount: number;
  warnCount: number;
  rollbackCount: number;
  lastErrorAt: number | null;
}

const MAX_EVENTS = 100;
const SENSITIVE_KEY_RE = /(email|token|secret|password|key|auth|cookie|phone|address)/i;
const EMAIL_VALUE_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const eventBuffer: ObservabilityEvent[] = [];
const listeners = new Set<(event: ObservabilityEvent) => void>();

let initialized = false;
let errorCount = 0;
let warnCount = 0;
let rollbackCount = 0;
let lastErrorAt: number | null = null;
let cleanupGlobalHooks: (() => void) | null = null;

function sanitizeString(value: string): string {
  return value.replace(EMAIL_VALUE_RE, '[redacted-email]').slice(0, 300);
}

export function sanitizeMetadata(
  raw?: Record<string, unknown>
): Record<string, string | number | boolean | null> | undefined {
  if (!raw) return undefined;
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      clean[key] = '[redacted]';
      continue;
    }
    if (val === null || typeof val === 'boolean' || typeof val === 'number') {
      clean[key] = typeof val === 'number' && !Number.isFinite(val) ? null : val;
    } else if (typeof val === 'string') {
      clean[key] = sanitizeString(val);
    } else if (val !== undefined) {
      clean[key] = sanitizeString(String(val));
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function recordEvent(params: {
  level?: ObservabilityLevel;
  category: ObservabilityCategory;
  name: string;
  message?: string;
  metadata?: Record<string, unknown>;
}): ObservabilityEvent {
  const level = params.level ?? 'info';
  const entry: ObservabilityEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
    level,
    category: params.category,
    name: params.name,
    message: params.message ? sanitizeString(params.message) : undefined,
    metadata: sanitizeMetadata(params.metadata),
  };

  if (level === 'error') {
    errorCount += 1;
    lastErrorAt = entry.timestamp;
  } else if (level === 'warn') {
    warnCount += 1;
  }
  if (params.category === 'rollback') {
    rollbackCount += 1;
  }

  eventBuffer.push(entry);
  if (eventBuffer.length > MAX_EVENTS) {
    eventBuffer.splice(0, eventBuffer.length - MAX_EVENTS);
  }

  for (const listener of listeners) {
    try {
      listener(entry);
    } catch {
      // Never allow observer listeners to crash the app
    }
  }

  return entry;
}

export function recordError(
  category: ObservabilityCategory,
  name: string,
  error: unknown,
  metadata?: Record<string, unknown>
): ObservabilityEvent {
  const rawMessage = error instanceof Error ? error.message : String(error ?? 'Unknown error');
  return recordEvent({
    level: 'error',
    category,
    name,
    message: rawMessage,
    metadata,
  });
}

export function measurePerformance<T>(name: string, fn: () => T): T {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    return fn();
  } finally {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const durationMs = Math.round((end - start) * 100) / 100;
    recordEvent({
      level: 'info',
      category: 'performance',
      name,
      metadata: { durationMs },
    });
  }
}

export function initObservability(): () => void {
  if (initialized && cleanupGlobalHooks) {
    return cleanupGlobalHooks;
  }
  initialized = true;

  recordEvent({
    level: 'info',
    category: 'lifecycle',
    name: 'app_boot',
  });

  if (typeof window === 'undefined') {
    cleanupGlobalHooks = () => {
      initialized = false;
    };
    return cleanupGlobalHooks;
  }

  const onWindowError = (event: ErrorEvent) => {
    recordError('ui', 'window_error', event.error ?? event.message, {
      filename: event.filename ? event.filename.split('/').pop() ?? '' : '',
      lineno: event.lineno || 0,
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    recordError('lifecycle', 'unhandled_rejection', event.reason);
  };

  window.addEventListener('error', onWindowError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  cleanupGlobalHooks = () => {
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
    initialized = false;
    cleanupGlobalHooks = null;
  };

  return cleanupGlobalHooks;
}

export function subscribeObservability(
  listener: (event: ObservabilityEvent) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getObservabilityEvents(): readonly ObservabilityEvent[] {
  return [...eventBuffer];
}

export function getObservabilityHealth(): ObservabilityHealthSummary {
  return {
    initialized,
    totalEvents: eventBuffer.length,
    errorCount,
    warnCount,
    rollbackCount,
    lastErrorAt,
  };
}

export function resetObservabilityForTests(): void {
  if (cleanupGlobalHooks) {
    cleanupGlobalHooks();
  }
  eventBuffer.length = 0;
  listeners.clear();
  initialized = false;
  errorCount = 0;
  warnCount = 0;
  rollbackCount = 0;
  lastErrorAt = null;
}
