import { describe, it, expect } from 'vitest';

describe('Environment Variables Configuration', () => {
  it('should have Taiwan version environment variables set', () => {
    const apiUrlTw = process.env.NEXT_PUBLIC_API_URL_TW;
    const appNameTw = process.env.NEXT_PUBLIC_APP_NAME_TW;
    const languageTw = process.env.NEXT_PUBLIC_LANGUAGE_TW;

    expect(apiUrlTw).toBe('https://api.simeng.tw');
    expect(appNameTw).toBe('喜萌');
    expect(languageTw).toBe('zh-TW');
  });

  it('should have International version environment variables set', () => {
    const apiUrlIntl = process.env.NEXT_PUBLIC_API_URL_INTL;
    const appNameIntl = process.env.NEXT_PUBLIC_APP_NAME_INTL;
    const languageIntl = process.env.NEXT_PUBLIC_LANGUAGE_INTL;

    expect(apiUrlIntl).toBe('https://api.simengglobal.com');
    expect(appNameIntl).toBe('SIMENG Global');
    expect(languageIntl).toBe('en');
  });

  it('should have valid API URLs', () => {
    const apiUrlTw = process.env.NEXT_PUBLIC_API_URL_TW;
    const apiUrlIntl = process.env.NEXT_PUBLIC_API_URL_INTL;

    // Check if URLs are valid
    expect(apiUrlTw).toMatch(/^https:\/\//);
    expect(apiUrlIntl).toMatch(/^https:\/\//);

    // Check if URLs are different
    expect(apiUrlTw).not.toBe(apiUrlIntl);
  });

  it('should have valid language codes', () => {
    const languageTw = process.env.NEXT_PUBLIC_LANGUAGE_TW;
    const languageIntl = process.env.NEXT_PUBLIC_LANGUAGE_INTL;

    expect(languageTw).toMatch(/^[a-z]{2}(-[A-Z]{2})?$/);
    expect(languageIntl).toMatch(/^[a-z]{2}(-[A-Z]{2})?$/);

    expect(languageTw).toBe('zh-TW');
    expect(languageIntl).toBe('en');
  });

  it('should have app names configured', () => {
    const appNameTw = process.env.NEXT_PUBLIC_APP_NAME_TW;
    const appNameIntl = process.env.NEXT_PUBLIC_APP_NAME_INTL;

    expect(appNameTw).toBeTruthy();
    expect(appNameIntl).toBeTruthy();
    expect(appNameTw).not.toBe(appNameIntl);
  });
});
