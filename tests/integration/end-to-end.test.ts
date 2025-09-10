import { HybridTracker } from '../../src/core/tracker';

// Mock fetch for API calls
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('End-to-End Integration Tests', () => {
  let tracker: HybridTracker;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset DOM state
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://example.com/',
        pathname: '/',
        search: '',
        hostname: 'example.com'
      },
      writable: true
    });

    Object.defineProperty(document, 'referrer', {
      value: '',
      writable: true
    });

    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      writable: true
    });

    // Mock successful API responses
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ success: true, trackingId: 'track_123' })
    });

    // Clear localStorage
    localStorage.clear();
  });

  describe('Facebook Detection and Tracking', () => {
    it('should detect Facebook from UTM parameters and track events', async () => {
      // Setup Facebook UTM URL
      window.location.search = '?utm_source=facebook&utm_campaign=summer_sale&utm_medium=social';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        debug: true
      });

      // Wait for initialization
      await new Promise(resolve => setTimeout(resolve, 150));

      // Verify tracking source detection
      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('facebook');
      expect(trackingSource.utm_campaign).toBe('summer_sale');
      expect(trackingSource.utm_medium).toBe('social');
      expect(trackingSource.tracking_type).toBe('utm');

      // Track a custom event
      const eventResult = await tracker.trackEvent('button_click', { location: 'hero' });
      expect(eventResult).toBe(true);

      // Verify API call was made with correct data
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/api/tracking',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          }),
          body: expect.stringContaining('facebook')
        })
      );

      // Parse the request body to verify data
      const apiCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
      const requestBody = JSON.parse(apiCall[1].body);
      
      expect(requestBody.utm_source).toBe('facebook');
      expect(requestBody.utm_campaign).toBe('summer_sale');
      expect(requestBody.eventType).toBe('button_click');
      expect(requestBody.eventData.location).toBe('hero');
    });

    it('should detect Facebook from fbclid parameter', async () => {
      window.location.search = '?fbclid=IwAR123456789abcdef';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('facebook');
      expect(trackingSource.utm_medium).toBe('social');
      expect(trackingSource.fbclid).toBe('IwAR123456789abcdef');
      expect(trackingSource.tracking_type).toBe('platform_detection');
      expect(trackingSource.detection_method).toBe('fbclid_parameter');
    });

    it('should detect Facebook from User-Agent', async () => {
      navigator.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0) [FBAN/FBIOS;FBDV/iPhone12,1] Mobile/15E148';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('facebook');
      expect(trackingSource.tracking_type).toBe('browser_detection');
      expect(trackingSource.detection_method).toBe('facebook_user_agent');
    });

    it('should detect Facebook from referrer', async () => {
      document.referrer = 'https://www.facebook.com/';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('facebook');
      expect(trackingSource.tracking_type).toBe('referrer_detection');
      expect(trackingSource.detection_method).toBe('facebook_referrer');
      expect(trackingSource.raw_referrer).toBe('https://www.facebook.com/');
    });
  });

  describe('Zalo Detection and Tracking', () => {
    it('should detect Zalo from zarsrc parameter', async () => {
      window.location.search = '?zarsrc=zalo123&zatype=share';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('zalo');
      expect(trackingSource.utm_medium).toBe('social');
      expect(trackingSource.zarsrc).toBe('zalo123');
      expect(trackingSource.zatype).toBe('share');
      expect(trackingSource.tracking_type).toBe('platform_detection');
    });

    it('should detect Zalo from User-Agent', async () => {
      navigator.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ZaloPC/1.0 Safari/537.36';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('zalo');
      expect(trackingSource.tracking_type).toBe('browser_detection');
      expect(trackingSource.detection_method).toBe('zalo_user_agent');
    });

    it('should detect Zalo from referrer', async () => {
      document.referrer = 'https://zalo.me/';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('zalo');
      expect(trackingSource.tracking_type).toBe('referrer_detection');
    });
  });

  describe('Google Detection and Tracking', () => {
    it('should detect Google from gclid parameter', async () => {
      window.location.search = '?gclid=Cj0KCQjw123456789';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('google');
      expect(trackingSource.utm_medium).toBe('cpc');
      expect(trackingSource.gclid).toBe('Cj0KCQjw123456789');
      expect(trackingSource.tracking_type).toBe('platform_detection');
    });

    it('should detect Google from referrer', async () => {
      document.referrer = 'https://www.google.com/search?q=test';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('google');
      expect(trackingSource.tracking_type).toBe('referrer_detection');
    });
  });

  describe('Priority System', () => {
    it('should prioritize UTM over platform detection', async () => {
      // Both UTM and fbclid present - UTM should win
      window.location.search = '?utm_source=google&utm_campaign=search&fbclid=IwAR123';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('google');
      expect(trackingSource.utm_campaign).toBe('search');
      expect(trackingSource.tracking_type).toBe('utm');
    });

    it('should prioritize platform detection over browser detection', async () => {
      // Both gclid and Facebook User-Agent - gclid should win
      window.location.search = '?gclid=Cj0KCQjw123';
      navigator.userAgent = 'Mozilla/5.0... [FBAN/FBIOS]...';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('google');
      expect(trackingSource.tracking_type).toBe('platform_detection');
    });

    it('should prioritize browser detection over referrer detection', async () => {
      // Both Zalo User-Agent and Facebook referrer - User-Agent should win
      navigator.userAgent = 'Mozilla/5.0... ZaloPC/1.0...';
      document.referrer = 'https://www.facebook.com/';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('zalo');
      expect(trackingSource.tracking_type).toBe('browser_detection');
    });

    it('should fall back to direct traffic when nothing detected', async () => {
      // No UTM, no platform IDs, regular browser, no referrer
      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const trackingSource = tracker.getTrackingSource();
      expect(trackingSource.utm_source).toBe('direct');
      expect(trackingSource.utm_medium).toBe('none');
      expect(trackingSource.tracking_type).toBe('direct');
    });
  });

  describe('Session and User Management', () => {
    it('should maintain session across page views', async () => {
      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const sessionId1 = tracker.getSessionId();
      
      // Track multiple events
      await tracker.trackPageView('/page1');
      await tracker.trackPageView('/page2');
      
      const sessionId2 = tracker.getSessionId();
      
      expect(sessionId1).toBe(sessionId2);
      expect(sessionId1).toMatch(/^\d+_[a-z0-9]{9}$/);
    });

    it('should associate events with user ID when set', async () => {
      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        userId: 'user_123'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      expect(tracker.getUserId()).toBe('user_123');

      await tracker.trackEvent('login', { method: 'oauth' });

      // Verify API call includes user ID
      const apiCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
      const requestBody = JSON.parse(apiCall[1].body);
      expect(requestBody.userId).toBe('user_123');
    });

    it('should update user ID dynamically', async () => {
      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      // Initially no user ID
      expect(tracker.getUserId()).toBeNull();

      // Set user ID
      tracker.setUserId('user_456');
      expect(tracker.getUserId()).toBe('user_456');

      // Track event with user ID
      await tracker.trackEvent('user_action');

      const apiCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
      const requestBody = JSON.parse(apiCall[1].body);
      expect(requestBody.userId).toBe('user_456');
    });
  });

  describe('Conversion Tracking', () => {
    it('should track conversions with attribution', async () => {
      window.location.search = '?utm_source=facebook&utm_campaign=conversion_test';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      // Track a conversion
      const result = await tracker.trackConversion('purchase', 199.99, {
        product: 'premium_plan',
        currency: 'USD'
      });

      expect(result).toBe(true);

      // Verify conversion API call
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/api/tracking/conversion',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('purchase')
        })
      );

      const conversionCall = mockFetch.mock.calls.find(call => 
        call[0].includes('/conversion')
      );
      const requestBody = JSON.parse(conversionCall[1].body);
      
      expect(requestBody.conversionType).toBe('purchase');
      expect(requestBody.conversionValue).toBe(199.99);
      expect(requestBody.eventData.product).toBe('premium_plan');
    });
  });

  describe('API Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        retryAttempts: 2,
        retryDelay: 100
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('network_error_test');

      expect(result).toBe(false);
      expect(mockFetch).toHaveBeenCalledTimes(2); // Initial + 1 retry (2 attempts total)
    });

    it('should handle HTTP errors gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({ error: 'Server error' })
      });

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking'
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('http_error_test');

      expect(result).toBe(false);
    });

    it('should retry on failure and succeed eventually', async () => {
      // First call fails, second succeeds
      mockFetch
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValueOnce({
          ok: true,
          json: jest.fn().mockResolvedValue({ success: true })
        });

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        retryAttempts: 3,
        retryDelay: 50
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('retry_success_test');

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(2); // Initial + 1 retry
    });
  });

  describe('Debug Mode', () => {
    it('should provide detailed debug information', async () => {
      window.location.search = '?utm_source=facebook&fbclid=test123';

      tracker = new HybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        debug: true
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const debugInfo = tracker.getDebugInfo();
      
      expect(debugInfo).toBeDefined();
      expect(debugInfo?.detectionSteps).toBeInstanceOf(Array);
      expect(debugInfo?.detectionSteps.length).toBeGreaterThan(0);
      
      // Should contain the successful UTM detection step
      const utmStep = debugInfo?.detectionSteps.find(step => 
        step.method === 'utm_parameters' && step.success
      );
      expect(utmStep).toBeDefined();
    });
  });
});