import { describe, expect, it } from 'vitest';
import { Colors } from '@/constants/colors';
import { BACKGROUND_THEMES } from '@/theme/themeTokens';
import {
  PRODUCTION_HTTPS_URL,
  ensureHttpsUrl,
  getAppHttpsUrl,
  isLocalHostName,
} from '@/utils/httpsUtils';
import { getActiveAppHttpsLink, getWhatsAppUrl } from '@/utils/globalUtils';
import { sanitizeSettingsPartial } from '@/utils/rollback';

describe('HTTPS link utilities and unified background tokens', () => {
  it('upgrades insecure http URLs to https and rejects dangerous schemes', () => {
    expect(ensureHttpsUrl('http://example.com/path?q=1')).toBe('https://example.com/path?q=1');
    expect(ensureHttpsUrl('https://subbah.example/test')).toBe('https://subbah.example/test');
    expect(ensureHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(ensureHttpsUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(ensureHttpsUrl('')).toBeNull();
    expect(ensureHttpsUrl(null)).toBeNull();
  });

  it('preserves localhost http only when explicitly allowed for local dev', () => {
    expect(isLocalHostName('localhost')).toBe(true);
    expect(isLocalHostName('127.0.0.1')).toBe(true);
    expect(isLocalHostName('example.com')).toBe(false);

    expect(ensureHttpsUrl('http://localhost:3000/test', { allowLocalHttp: true })).toBe(
      'http://localhost:3000/test'
    );
    expect(ensureHttpsUrl('http://localhost:3000/test')).toBe('https://localhost:3000/test');
  });

  it('resolves valid active HTTPS URLs for sharing and canonical links', () => {
    const appUrl = getAppHttpsUrl();
    expect(appUrl.startsWith('https://')).toBe(true);
    expect(appUrl).toContain(new URL(PRODUCTION_HTTPS_URL).host);
    expect(getActiveAppHttpsLink().startsWith('https://')).toBe(true);
    expect(getWhatsAppUrl().startsWith('https://wa.me/')).toBe(true);
  });

  it('uses unified single background colors matching Tasbih across theme modes', () => {
    expect(Colors.dark.background).toBe('#141825');
    expect(Colors.golden.background).toBe('#0B0A07');
    expect(Colors.light.background).toBe('#FFF8F0');
    expect(BACKGROUND_THEMES.default.colors).toEqual(['#FFF8F0', '#FFF8F0']);
  });
});

describe('Dark mode settings sanitization', () => {
  it('validates theme and followSystemTheme fields safely', () => {
    expect(
      sanitizeSettingsPartial({ theme: 'light', followSystemTheme: true })
    ).toEqual({
      theme: 'light',
      followSystemTheme: true,
    });

    expect(
      sanitizeSettingsPartial({ theme: 'invalid', followSystemTheme: 'yes' })
    ).toEqual({});
  });
});
