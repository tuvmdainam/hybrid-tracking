import {
  parseUrlParams,
  getCurrentUrl,
  getReferrer,
  extractDomain,
  cleanUrl,
  isValidUrl,
  normalizeUtmSource
} from '../../src/utils/url';

describe('URL Utils', () => {
  describe('parseUrlParams', () => {
    it('should parse URL parameters correctly', () => {
      const url = 'https://example.com/?utm_source=facebook&utm_campaign=test&param=value';
      const params = parseUrlParams(url);

      expect(params).toEqual({
        utm_source: 'facebook',
        utm_campaign: 'test',
        param: 'value'
      });
    });

    it('should handle URL with hash', () => {
      const url = 'https://example.com/?param=value#section';
      const params = parseUrlParams(url);

      expect(params).toEqual({
        param: 'value'
      });
    });

    it('should handle URL with encoded parameters', () => {
      const url = 'https://example.com/?message=hello%20world&email=test%40example.com';
      const params = parseUrlParams(url);

      expect(params).toEqual({
        message: 'hello world',
        email: 'test@example.com'
      });
    });

    it('should handle URL without parameters', () => {
      const url = 'https://example.com/';
      const params = parseUrlParams(url);

      expect(params).toEqual({});
    });

    it('should handle invalid URL', () => {
      const url = 'not-a-valid-url';
      const params = parseUrlParams(url);

      expect(params).toEqual({});
    });

    it('should convert parameter keys to lowercase', () => {
      const url = 'https://example.com/?UTM_SOURCE=facebook&Utm_Campaign=TEST';
      const params = parseUrlParams(url);

      expect(params).toEqual({
        utm_source: 'facebook',
        utm_campaign: 'TEST'
      });
    });
  });

  describe('getCurrentUrl', () => {
    it('should return current URL from window.location', () => {
      Object.defineProperty(window, 'location', {
        value: { href: 'https://test.com/page?param=value' },
        writable: true
      });

      const url = getCurrentUrl();
      expect(url).toBe('https://test.com/page?param=value');
    });

    it('should return empty string when window is not available', () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      const url = getCurrentUrl();
      expect(url).toBe('');

      global.window = originalWindow;
    });
  });

  describe('getReferrer', () => {
    it('should return referrer from document.referrer', () => {
      Object.defineProperty(document, 'referrer', {
        value: 'https://facebook.com/',
        writable: true
      });

      const referrer = getReferrer();
      expect(referrer).toBe('https://facebook.com/');
    });

    it('should return empty string when document is not available', () => {
      const originalDocument = global.document;
      // @ts-ignore
      delete global.document;

      const referrer = getReferrer();
      expect(referrer).toBe('');

      global.document = originalDocument;
    });
  });

  describe('extractDomain', () => {
    it('should extract domain from URL', () => {
      const domain = extractDomain('https://www.facebook.com/path/to/page?param=value');
      expect(domain).toBe('www.facebook.com');
    });

    it('should handle URLs without www', () => {
      const domain = extractDomain('https://facebook.com/');
      expect(domain).toBe('facebook.com');
    });

    it('should handle URLs with ports', () => {
      const domain = extractDomain('https://localhost:3000/');
      expect(domain).toBe('localhost');
    });

    it('should return lowercase domain', () => {
      const domain = extractDomain('https://FACEBOOK.COM/');
      expect(domain).toBe('facebook.com');
    });

    it('should handle invalid URLs', () => {
      const domain = extractDomain('not-a-valid-url');
      expect(domain).toBe('');
    });
  });

  describe('cleanUrl', () => {
    it('should remove tracking parameters but keep UTM', () => {
      const url = 'https://example.com/?utm_source=facebook&fbclid=123&gclid=456&param=value';
      const cleaned = cleanUrl(url);

      expect(cleaned).toContain('utm_source=facebook');
      expect(cleaned).toContain('param=value');
      expect(cleaned).not.toContain('fbclid');
      expect(cleaned).not.toContain('gclid');
    });

    it('should handle URL with only tracking parameters', () => {
      const url = 'https://example.com/?fbclid=123&gclid=456';
      const cleaned = cleanUrl(url);

      expect(cleaned).toBe('https://example.com/');
    });

    it('should handle URL without parameters', () => {
      const url = 'https://example.com/path';
      const cleaned = cleanUrl(url);

      expect(cleaned).toBe(url);
    });

    it('should handle invalid URLs', () => {
      const url = 'not-a-valid-url';
      const cleaned = cleanUrl(url);

      expect(cleaned).toBe(url);
    });

    it('should remove all tracking parameter types', () => {
      const url = 'https://example.com/?fbclid=123&gclid=456&zarsrc=789&igshid=abc&ttclid=def';
      const cleaned = cleanUrl(url);

      expect(cleaned).toBe('https://example.com/');
    });
  });

  describe('isValidUrl', () => {
    it('should return true for valid URLs', () => {
      const validUrls = [
        'https://example.com',
        'http://example.com',
        'https://www.example.com/path?param=value#hash',
        'https://localhost:3000',
        'https://192.168.1.1'
      ];

      validUrls.forEach(url => {
        expect(isValidUrl(url)).toBe(true);
      });
    });

    it('should return false for invalid URLs', () => {
      const invalidUrls = [
        'not-a-url',
        'example.com',
        'https://',
        'ftp://example.com',
        '',
        null,
        undefined
      ];

      invalidUrls.forEach(url => {
        expect(isValidUrl(url as string)).toBe(false);
      });
    });
  });

  describe('normalizeUtmSource', () => {
    it('should normalize common source variations', () => {
      const testCases = [
        { input: 'fb', expected: 'facebook' },
        { input: 'FB', expected: 'facebook' },
        { input: 'meta', expected: 'facebook' },
        { input: 'ig', expected: 'instagram' },
        { input: 'tt', expected: 'tiktok' },
        { input: 'google', expected: 'google' },
        { input: 'gg', expected: 'google' },
        { input: 'youtube', expected: 'youtube' },
        { input: 'yt', expected: 'youtube' },
        { input: 'linkedin', expected: 'linkedin' },
        { input: 'li', expected: 'linkedin' },
        { input: 'twitter', expected: 'twitter' },
        { input: 'x', expected: 'twitter' }
      ];

      testCases.forEach(({ input, expected }) => {
        expect(normalizeUtmSource(input)).toBe(expected);
      });
    });

    it('should preserve unknown sources', () => {
      const unknownSources = ['custom_source', 'newsletter', 'affiliate'];

      unknownSources.forEach(source => {
        expect(normalizeUtmSource(source)).toBe(source);
      });
    });

    it('should handle whitespace and mixed case', () => {
      expect(normalizeUtmSource(' FB ')).toBe('facebook');
      expect(normalizeUtmSource('Facebook')).toBe('facebook');
      expect(normalizeUtmSource('GOOGLE')).toBe('google');
    });
  });
});