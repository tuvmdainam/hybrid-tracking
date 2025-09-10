import {
  getUserAgent,
  detectZaloBrowser,
  detectFacebookBrowser,
  detectInstagramBrowser,
  detectTikTokBrowser,
  detectMobileBrowser,
  getBrowserInfo,
  extractUserAgentSnippet
} from '../../src/utils/browser';

describe('Browser Utils', () => {
  describe('getUserAgent', () => {
    it('should return navigator.userAgent when available', () => {
      const mockUserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
      
      Object.defineProperty(navigator, 'userAgent', {
        value: mockUserAgent,
        writable: true
      });

      expect(getUserAgent()).toBe(mockUserAgent);
    });

    it('should return empty string when navigator is not available', () => {
      const originalNavigator = global.navigator;
      // @ts-ignore
      delete global.navigator;

      expect(getUserAgent()).toBe('');

      global.navigator = originalNavigator;
    });
  });

  describe('detectZaloBrowser', () => {
    const zaloUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ZaloPC/1.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) ZaloMobile/8.0',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) Gecko/68.0 Firefox/68.0 Zalo/1.0',
      'Mozilla/5.0 (X11; Linux x86_64) ZaloBrowser/1.0'
    ];

    const nonZaloUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/91.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Safari/605.1.15',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) Firefox/68.0'
    ];

    it('should detect Zalo browsers correctly', () => {
      zaloUserAgents.forEach(ua => {
        expect(detectZaloBrowser(ua)).toBe(true);
      });
    });

    it('should not detect non-Zalo browsers', () => {
      nonZaloUserAgents.forEach(ua => {
        expect(detectZaloBrowser(ua)).toBe(false);
      });
    });

    it('should use global navigator.userAgent when no parameter provided', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'ZaloPC/1.0',
        writable: true
      });

      expect(detectZaloBrowser()).toBe(true);
    });
  });

  describe('detectFacebookBrowser', () => {
    const facebookUserAgents = [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) [FBAN/FBIOS;FBDV/iPhone12,1]',
      'Mozilla/5.0 (Linux; Android 10; SM-G973F) [FBAV/290.0.0.44.113;FBBV/233608768]',
      'Mozilla/5.0 (X11; Linux x86_64) FB_IAB/FB4A',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FBSV/14.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 13_0 like Mac OS X) FBBV/233608768',
      'Mozilla/5.0 (Android 9; Mobile; rv:68.0) FacebookApp/1.0'
    ];

    const nonFacebookUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/91.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Safari/605.1.15',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) Firefox/68.0'
    ];

    it('should detect Facebook browsers correctly', () => {
      facebookUserAgents.forEach(ua => {
        expect(detectFacebookBrowser(ua)).toBe(true);
      });
    });

    it('should not detect non-Facebook browsers', () => {
      nonFacebookUserAgents.forEach(ua => {
        expect(detectFacebookBrowser(ua)).toBe(false);
      });
    });
  });

  describe('detectInstagramBrowser', () => {
    const instagramUserAgents = [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Instagram/1.0',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) Instagram/195.0.0.28.123',
      'Mozilla/5.0 (Linux; Android 9; SM-G960F) IGAB/1.0'
    ];

    const nonInstagramUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Safari/605.1.15'
    ];

    it('should detect Instagram browsers correctly', () => {
      instagramUserAgents.forEach(ua => {
        expect(detectInstagramBrowser(ua)).toBe(true);
      });
    });

    it('should not detect non-Instagram browsers', () => {
      nonInstagramUserAgents.forEach(ua => {
        expect(detectInstagramBrowser(ua)).toBe(false);
      });
    });
  });

  describe('detectTikTokBrowser', () => {
    const tiktokUserAgents = [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) TikTok/1.0',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) musical_ly/1.0',
      'Mozilla/5.0 (Linux; Android 9; SM-G960F) BytedanceWebview/1.0'
    ];

    const nonTiktokUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Safari/605.1.15'
    ];

    it('should detect TikTok browsers correctly', () => {
      tiktokUserAgents.forEach(ua => {
        expect(detectTikTokBrowser(ua)).toBe(true);
      });
    });

    it('should not detect non-TikTok browsers', () => {
      nonTiktokUserAgents.forEach(ua => {
        expect(detectTikTokBrowser(ua)).toBe(false);
      });
    });
  });

  describe('detectMobileBrowser', () => {
    const mobileUserAgents = [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) Safari/605.1.15',
      'Mozilla/5.0 (Android 10; Mobile; rv:68.0) Firefox/68.0',
      'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X) Safari/605.1.15',
      'Mozilla/5.0 (Linux; Android 9; SM-G960F) Chrome/91.0',
      'Mozilla/5.0 (iPod touch; CPU iPhone OS 13_0 like Mac OS X) Safari/605.1.15',
      'Mozilla/5.0 (BlackBerry; U; BlackBerry 9900; en) AppleWebKit/534.11',
      'Mozilla/5.0 (compatible; MSIE 9.0; Windows Phone OS 7.5) Opera Mini/7.0'
    ];

    const desktopUserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
      'Mozilla/5.0 (X11; Linux x86_64) Firefox/89.0'
    ];

    it('should detect mobile browsers correctly', () => {
      mobileUserAgents.forEach(ua => {
        expect(detectMobileBrowser(ua)).toBe(true);
      });
    });

    it('should not detect desktop browsers as mobile', () => {
      desktopUserAgents.forEach(ua => {
        expect(detectMobileBrowser(ua)).toBe(false);
      });
    });
  });

  describe('getBrowserInfo', () => {
    it('should return comprehensive browser information', () => {
      const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) [FBAN/FBIOS] Mobile/15E148';
      
      const info = getBrowserInfo(userAgent);

      expect(info).toEqual({
        isZalo: false,
        isFacebook: true,
        isInstagram: false,
        isTikTok: false,
        isMobile: true,
        userAgent
      });
    });

    it('should detect multiple browser types', () => {
      const zaloUserAgent = 'Mozilla/5.0 (Android 10; Mobile) ZaloMobile/1.0';
      
      const info = getBrowserInfo(zaloUserAgent);

      expect(info.isZalo).toBe(true);
      expect(info.isMobile).toBe(true);
      expect(info.isFacebook).toBe(false);
    });

    it('should use global navigator.userAgent when no parameter provided', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'ZaloPC/1.0',
        writable: true
      });

      const info = getBrowserInfo();

      expect(info.isZalo).toBe(true);
      expect(info.userAgent).toBe('ZaloPC/1.0');
    });
  });

  describe('extractUserAgentSnippet', () => {
    it('should extract relevant user agent snippets', () => {
      const testCases = [
        {
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ZaloPC/1.0 Safari/537.36',
          expected: 'ZaloPC/1.0'
        },
        {
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0) ZaloMobile/8.0 Mobile/15E148',
          expected: 'ZaloMobile/8.0'
        },
        {
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0) [FBAN/FBIOS;FBDV/iPhone12,1] Mobile/15E148',
          expected: 'FBAN/FBIOS;FBDV/iPhone12,1'
        },
        {
          userAgent: 'Mozilla/5.0 (Linux; Android 10) FBAV/290.0.0.44.113 Chrome/91.0',
          expected: 'FBAV/290.0.0.44.113'
        },
        {
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FB_IAB/FB4A Chrome/91.0',
          expected: 'FB_IAB/FB4A'
        },
        {
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0) Instagram/195.0 Mobile/15E148',
          expected: 'Instagram/195.0'
        },
        {
          userAgent: 'Mozilla/5.0 (Android 10; Mobile) TikTok/19.5.0 Chrome/91.0',
          expected: 'TikTok/19.5.0'
        }
      ];

      testCases.forEach(({ userAgent, expected }) => {
        expect(extractUserAgentSnippet(userAgent)).toBe(expected);
      });
    });

    it('should return empty string for unknown user agents', () => {
      const unknownUserAgents = [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15'
      ];

      unknownUserAgents.forEach(ua => {
        expect(extractUserAgentSnippet(ua)).toBe('');
      });
    });

    it('should use global navigator.userAgent when no parameter provided', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Test) ZaloPC/1.0',
        writable: true
      });

      expect(extractUserAgentSnippet()).toBe('ZaloPC/1.0');
    });
  });
});