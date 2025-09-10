import { TrafficSourceDetector } from '../../src/core/detector';

describe('TrafficSourceDetector', () => {
  let detector: TrafficSourceDetector;

  beforeEach(() => {
    detector = new TrafficSourceDetector(true);
  });

  describe('detectTrafficSource', () => {
    it('should detect Facebook from UTM parameters', () => {
      const url = 'https://example.com/?utm_source=facebook&utm_campaign=test&utm_medium=social';
      const result = detector.detectTrafficSource(url);

      expect(result.source.utm_source).toBe('facebook');
      expect(result.source.utm_campaign).toBe('test');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.tracking_type).toBe('utm');
      expect(result.source.detection_method).toBe('utm_parameters');
      expect(result.confidence).toBe(100);
    });

    it('should detect Facebook from fbclid parameter', () => {
      const url = 'https://example.com/?fbclid=IwAR123456789abcdef';
      const result = detector.detectTrafficSource(url);

      expect(result.source.utm_source).toBe('facebook');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.fbclid).toBe('IwAR123456789abcdef');
      expect(result.source.tracking_type).toBe('platform_detection');
      expect(result.source.detection_method).toBe('fbclid_parameter');
      expect(result.confidence).toBe(95);
    });

    it('should detect Google from gclid parameter', () => {
      const url = 'https://example.com/?gclid=Cj0KCQjw123456789';
      const result = detector.detectTrafficSource(url);

      expect(result.source.utm_source).toBe('google');
      expect(result.source.utm_medium).toBe('cpc');
      expect(result.source.gclid).toBe('Cj0KCQjw123456789');
      expect(result.source.tracking_type).toBe('platform_detection');
      expect(result.source.detection_method).toBe('gclid_parameter');
    });

    it('should detect Zalo from zarsrc parameter', () => {
      const url = 'https://example.com/?zarsrc=zalo123';
      const result = detector.detectTrafficSource(url);

      expect(result.source.utm_source).toBe('zalo');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.zarsrc).toBe('zalo123');
      expect(result.source.tracking_type).toBe('platform_detection');
      expect(result.source.detection_method).toBe('zarsrc_parameter');
    });

    it('should detect Facebook from User-Agent', () => {
      const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBDV/iPhone12,1;FBMD/iPhone;FBSN/iOS;FBSV/14.0;FBSS/2;FBID/phone;FBLC/en_US;FBOP/5;FBCR/]';
      const result = detector.detectTrafficSource('https://example.com/', '', userAgent);

      expect(result.source.utm_source).toBe('facebook');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.tracking_type).toBe('browser_detection');
      expect(result.source.detection_method).toBe('facebook_user_agent');
      expect(result.confidence).toBe(90);
    });

    it('should detect Zalo from User-Agent', () => {
      const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36 ZaloPC/1.0';
      const result = detector.detectTrafficSource('https://example.com/', '', userAgent);

      expect(result.source.utm_source).toBe('zalo');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.tracking_type).toBe('browser_detection');
      expect(result.source.detection_method).toBe('zalo_user_agent');
    });

    it('should detect Facebook from referrer', () => {
      const referrer = 'https://www.facebook.com/';
      const result = detector.detectTrafficSource('https://example.com/', referrer);

      expect(result.source.utm_source).toBe('facebook');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.tracking_type).toBe('referrer_detection');
      expect(result.source.detection_method).toBe('facebook_referrer');
      expect(result.source.raw_referrer).toBe(referrer);
      expect(result.confidence).toBe(85);
    });

    it('should detect Google from referrer', () => {
      const referrer = 'https://www.google.com/search?q=test';
      const result = detector.detectTrafficSource('https://example.com/', referrer);

      expect(result.source.utm_source).toBe('google');
      expect(result.source.utm_medium).toBe('organic');
      expect(result.source.tracking_type).toBe('referrer_detection');
      expect(result.source.detection_method).toBe('google_referrer');
    });

    it('should detect Zalo from referrer', () => {
      const referrer = 'https://zalo.me/';
      const result = detector.detectTrafficSource('https://example.com/', referrer);

      expect(result.source.utm_source).toBe('zalo');
      expect(result.source.utm_medium).toBe('social');
      expect(result.source.tracking_type).toBe('referrer_detection');
      expect(result.source.detection_method).toBe('zalo_referrer');
    });

    it('should fall back to direct traffic when no source detected', () => {
      const result = detector.detectTrafficSource('https://example.com/');

      expect(result.source.utm_source).toBe('direct');
      expect(result.source.utm_medium).toBe('none');
      expect(result.source.tracking_type).toBe('direct');
      expect(result.source.detection_method).toBe('direct_traffic');
      expect(result.confidence).toBe(80);
    });

    it('should prioritize UTM over platform detection', () => {
      const url = 'https://example.com/?utm_source=google&utm_campaign=search&fbclid=IwAR123456789';
      const result = detector.detectTrafficSource(url);

      expect(result.source.utm_source).toBe('google');
      expect(result.source.utm_campaign).toBe('search');
      expect(result.source.tracking_type).toBe('utm');
      expect(result.confidence).toBe(100);
    });

    it('should prioritize platform detection over browser detection', () => {
      const url = 'https://example.com/?gclid=Cj0KCQjw123456789';
      const userAgent = 'Mozilla/5.0... FBAN/FBIOS...';
      const result = detector.detectTrafficSource(url, '', userAgent);

      expect(result.source.utm_source).toBe('google');
      expect(result.source.tracking_type).toBe('platform_detection');
      expect(result.confidence).toBe(95);
    });
  });

  describe('detectZaloBrowser', () => {
    it('should detect Zalo browser from ZaloPC', () => {
      const userAgent = 'Mozilla/5.0... ZaloPC/1.0';
      expect(detector.detectZaloBrowser(userAgent)).toBe(true);
    });

    it('should detect Zalo browser from ZaloMobile', () => {
      const userAgent = 'Mozilla/5.0... ZaloMobile/1.0';
      expect(detector.detectZaloBrowser(userAgent)).toBe(true);
    });

    it('should not detect Zalo browser from regular Chrome', () => {
      const userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';
      expect(detector.detectZaloBrowser(userAgent)).toBe(false);
    });
  });

  describe('detectFacebookBrowser', () => {
    it('should detect Facebook browser from FBAN', () => {
      const userAgent = 'Mozilla/5.0... [FBAN/FBIOS;FBDV/iPhone12,1...]';
      expect(detector.detectFacebookBrowser(userAgent)).toBe(true);
    });

    it('should detect Facebook browser from FB_IAB', () => {
      const userAgent = 'Mozilla/5.0... FB_IAB/FB4A...';
      expect(detector.detectFacebookBrowser(userAgent)).toBe(true);
    });

    it('should not detect Facebook browser from regular Safari', () => {
      const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15';
      expect(detector.detectFacebookBrowser(userAgent)).toBe(false);
    });
  });

  describe('getDebugInfo', () => {
    it('should return debug info when debug mode is enabled', () => {
      const debugDetector = new TrafficSourceDetector(true);
      debugDetector.detectTrafficSource('https://example.com/?utm_source=test');
      const debugInfo = debugDetector.getDebugInfo();

      expect(debugInfo).toBeDefined();
      expect(debugInfo?.url).toBe('');
      expect(debugInfo?.detectionSteps).toBeInstanceOf(Array);
      expect(debugInfo?.detectionSteps.length).toBeGreaterThan(0);
    });

    it('should return null when debug mode is disabled', () => {
      const nonDebugDetector = new TrafficSourceDetector(false);
      nonDebugDetector.detectTrafficSource('https://example.com/?utm_source=test');
      const debugInfo = nonDebugDetector.getDebugInfo();

      expect(debugInfo).toBeNull();
    });
  });
});