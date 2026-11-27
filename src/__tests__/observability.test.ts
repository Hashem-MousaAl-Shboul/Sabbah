import { beforeEach, describe, expect, it } from 'vitest';
import {
  getObservabilityEvents,
  getObservabilityHealth,
  initObservability,
  measurePerformance,
  recordError,
  recordEvent,
  resetObservabilityForTests,
  sanitizeMetadata,
  subscribeObservability,
} from '@/utils/observability';

describe('Observability Infrastructure', () => {
  beforeEach(() => {
    resetObservabilityForTests();
  });

  it('initializes once and records app_boot lifecycle event', () => {
    const cleanup = initObservability();
    const health = getObservabilityHealth();

    expect(health.initialized).toBe(true);
    expect(health.totalEvents).toBe(1);
    expect(getObservabilityEvents()[0]?.name).toBe('app_boot');

    // Second init is idempotent
    initObservability();
    expect(getObservabilityHealth().totalEvents).toBe(1);

    cleanup();
    expect(getObservabilityHealth().initialized).toBe(false);
  });

  it('redacts PII and sensitive fields from messages and metadata', () => {
    const cleanMeta = sanitizeMetadata({
      email: 'user@example.com',
      apiKey: 'secret-123',
      token: 'bearer-xyz',
      safeCount: 42,
      note: 'failed for test.person@domain.org',
    });

    expect(cleanMeta).toEqual({
      email: '[redacted]',
      apiKey: '[redacted]',
      token: '[redacted]',
      safeCount: 42,
      note: 'failed for [redacted-email]',
    });

    const evt = recordError('firestore', 'sync_failed', new Error('user@example.com denied'), {
      path: 'tasbih_leaderboard/u1',
      email: 'user@example.com',
    });

    expect(evt.message).toBe('[redacted-email] denied');
    expect(evt.metadata?.email).toBe('[redacted]');
    expect(getObservabilityHealth().errorCount).toBe(1);
  });

  it('caps event ring buffer at 100 entries and notifies subscribers safely', () => {
    let seen = 0;
    const unsub = subscribeObservability(() => {
      seen += 1;
    });
    // Subscriber throwing must not break caller
    const unsubBad = subscribeObservability(() => {
      throw new Error('observer failure');
    });

    for (let i = 0; i < 120; i++) {
      recordEvent({ category: 'navigation', name: `step_${i}` });
    }

    expect(seen).toBe(120);
    expect(getObservabilityEvents().length).toBe(100);
    expect(getObservabilityEvents()[0]?.name).toBe('step_20');

    unsub();
    unsubBad();
  });

  it('measures synchronous execution duration', () => {
    const result = measurePerformance('calc_test', () => 7 * 6);
    expect(result).toBe(42);
    const events = getObservabilityEvents();
    const perfEvent = events.find((e) => e.category === 'performance' && e.name === 'calc_test');
    expect(perfEvent).toBeDefined();
    expect(typeof perfEvent?.metadata?.durationMs).toBe('number');
  });
});
